// Even Agent settler. Watches for loan repayments sent to the agent wallet, then pays the lender
// exactly the agreed value, converting on Textile FX if needed, under the limited session key.
// Every transaction it sends carries Even's attribution tag.
//
// Run from the agent folder:   node settle.mjs           (asks YES before each settlement)
//                              node settle.mjs --auto    (settles without asking)
// Stop with Ctrl+C. Reads .env and .sessions (private). Writes .state and .evidence (private).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import readline from "node:readline/promises";
import { createClient, CELO, NATIVE_TOKEN, signerFromPrivateKey, deserializeSession } from "@altananetwork/sdk";
import { verifyTx, toDataSuffix, ERC_8021_MARKER } from "@celo/attribution-tags";
import { createPublicClient, http, encodeFunctionData, formatUnits, parseAbiItem } from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

const AUTO = process.argv.includes("--auto");
const API = "https://api.textilecredit.com/v2";
const CHAIN = 42220;
const TAG = "celo_ebbe2cd69837";
const REACTOR = "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3";
// One row per token the agent handles. Caps must match the session key's per-token spend limits (grant-session.mjs).
// To add a currency: add a row here (address, decimals, cap, dust), add it to grant-session.mjs, re-grant, test small.
const TOKENS = {
  USD: { addr: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", dec: 6, sym: "USD₮", cap: 150n * 10n ** 6n, dust: 10000n },                // 150 USD₮ per day; refunds below 0.01 are not worth a transfer
  NGN: { addr: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", dec: 6, sym: "cNGN", cap: 250000n * 10n ** 6n, dust: 10000000n },         // 250,000 cNGN per day; dust ₦10
  BRL: { addr: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", dec: 18, sym: "wBRL", cap: 900n * 10n ** 18n, dust: 5n * 10n ** 16n },   // 900 wBRL per day; dust R$0.05
  COP: { addr: "0x8a1D45e102e886510e891d2Ec656a708991e2D76", dec: 18, sym: "wCOP", cap: 550000n * 10n ** 18n, dust: 200n * 10n ** 18n },   // 550,000 wCOP per day (about $150); dust COL$200
  ARS: { addr: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D", dec: 18, sym: "wARS", cap: 275000n * 10n ** 18n, dust: 100n * 10n ** 18n },   // 275,000 wARS per day (about $150); dust AR$100
  IDR: { addr: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22", dec: 2, sym: "IDRX", cap: 2900000n * 10n ** 2n, dust: 1000n * 10n ** 2n },   // 2,900,000 IDRX per day (about $155); IDRX has 2 decimals; dust Rp1,000
};
const entries = Object.entries(TOKENS);
const TOK = Object.fromEntries(entries.map(([k, v]) => [k, v.addr]));
const SYM = Object.fromEntries(entries.map(([k, v]) => [k, v.sym]));
const CAP = Object.fromEntries(entries.map(([k, v]) => [k, v.cap]));
const DUST = Object.fromEntries(entries.map(([k, v]) => [k, v.dust]));
const LOCAL = Object.keys(TOKENS).filter((k) => k !== "USD");   // local-currency codes the agent supports
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const plain = (v) => JSON.stringify(v, (_, x) => (typeof x === "bigint" ? x.toString() : x), 2);
const fmt = (raw, c) => formatUnits(raw, TOKENS[c].dec) + " " + SYM[c];
const codeOf = (addr) => Object.keys(TOK).find((k) => same(TOK[k], addr));
const erc20 = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
];
const TRANSFER = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");

const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => { const t = l.trim(), i = t.indexOf("="); return [t.slice(0, i), t.slice(i + 1)]; }));
// Even Agent's Altana wallet. Every payment is sent by the session key; nothing here needs the owner key.
const AGENT = "0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783";
// Textile FX: with a partner API key, firm quotes need no signature from the wallet owner (Textile docs, Authentication),
// so the owner key does not have to be on the server. Without the key, fall back to signing Textile's proof of control.
const TEXTILE_KEY = env.TEXTILE_API_KEY || "";
const account = !TEXTILE_KEY && env.ADMIN_PRIVATE_KEY ? privateKeyToAccount(env.ADMIN_PRIVATE_KEY) : null;
if (!TEXTILE_KEY && !account) throw new Error("STOP: set TEXTILE_API_KEY (or ADMIN_PRIVATE_KEY) in .env");
if (account && account.address.toLowerCase() !== AGENT.toLowerCase()) throw new Error("STOP: ADMIN_PRIVATE_KEY is not the Even Agent wallet owner");
const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
const sfx = toDataSuffix(["even", TAG]);
if (typeof sfx !== "string" || !sfx.toLowerCase().endsWith(ERC_8021_MARKER.slice(2).toLowerCase())) throw new Error("STOP: unexpected tag suffix");
const stored = JSON.parse(readFileSync(".sessions/celo-session.json", "utf8"));
const session = deserializeSession(stored.session, signerFromPrivateKey(env.SESSION_PRIVATE_KEY));
const client = createClient({ chains: [CELO], appCode: ["even", TAG], agentIdentity: false });

// ---------- state ----------
mkdirSync(".state", { recursive: true }); mkdirSync(".evidence", { recursive: true });
const STATE = ".state/settle.json";
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { next: null, done: [] };
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 2));

// ---------- the loan terms, carried inside the borrower's own repayment transaction ----------
// The app appends "EVEN1|id|lender|local|unit|value|rcv;" after the transfer data (the token ignores it).
const MARK = Buffer.from("EVEN1|").toString("hex");
const MARKS = Buffer.from("EVENSWAP1|").toString("hex");
const MARKL = Buffer.from("EVENLEND1|").toString("hex");
function readTerms(input) {
  const hex = input.slice(2).toLowerCase();
  if (!hex.startsWith("a9059cbb")) return null;
  // a lender funding a loan: "EVENLEND1|id|borrower|local|value|rcv;" (convert everything sent, pay the borrower in rcv)
  const k = hex.indexOf(MARKL, 136);
  if (k >= 0) {
    const t = Buffer.from(hex.slice(k), "hex").toString("latin1"), e3 = t.indexOf(";");
    if (e3 < 0) return null;
    const [v3, id3, to3, local3, value3, rcv3] = t.slice(0, e3).split("|");
    if (v3 !== "EVENLEND1" || !/^EV-[A-Z0-9]{4,8}$/.test(id3) || !/^0x[0-9a-fA-F]{40}$/.test(to3) || !LOCAL.includes(local3)
      || rcv3 !== local3 || !/^\d+(\.\d{1,6})?$/.test(value3)) return { bad: t.slice(0, e3) };
    return { kind: "lend", id: id3, to: to3, buy: rcv3, value: value3 };
  }
  // a cash-out request: "EVENSWAP1|recipient|token-to-receive;" (convert everything sent, then send it to the recipient)
  const j = hex.indexOf(MARKS, 136);
  if (j >= 0) {
    const t = Buffer.from(hex.slice(j), "hex").toString("latin1"), e2 = t.indexOf(";");
    if (e2 < 0) return null;
    const [v2, to, buy] = t.slice(0, e2).split("|");
    if (v2 !== "EVENSWAP1" || !/^0x[0-9a-fA-F]{40}$/.test(to) || !TOK[buy]) return { bad: t.slice(0, e2) };
    return { kind: "swap", to, buy };
  }
  const i = hex.indexOf(MARK, 136);
  if (i < 0) return null;
  const text = Buffer.from(hex.slice(i), "hex").toString("latin1");
  const end = text.indexOf(";");
  if (end < 0) return null;
  const [v, id, lender, local, unit, value, rcv] = text.slice(0, end).split("|");
  if (v !== "EVEN1" || !/^EV-[A-Z0-9]{4,8}$/.test(id) || !/^0x[0-9a-fA-F]{40}$/.test(lender) || !LOCAL.includes(local)
    || ![ "USD", local ].includes(unit) || ![ "USD", local ].includes(rcv) || !/^\d+(\.\d{1,6})?$/.test(value)) return { bad: text.slice(0, end) };
  return { id, lender, local, unit, value, rcv };
}
const toRaw = (s, dec = 6) => { const [a, b = ""] = s.split("."); return BigInt(a) * 10n ** BigInt(dec) + BigInt((b + "0".repeat(dec)).slice(0, dec)); };
// convert a raw amount between USD and a local token at a rate (local units per 1 USD), without losing precision
const convRaw = (raw, from, to, rate) => {
  const r = BigInt(Math.round(rate * 1e6)), df = 10n ** BigInt(TOKENS[from].dec), dt = 10n ** BigInt(TOKENS[to].dec);
  return from === "USD" ? (raw * r * dt) / (df * 1000000n) : (raw * 1000000n * dt) / (r * df);
};

// ---------- Textile ----------
async function preview(sell, buy, amount) {
  const r = await fetch(API + "/rfq/preview", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId: CHAIN, sellToken: TOK[sell], buyToken: TOK[buy], sellAmount: amount.toString() }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("Textile preview HTTP " + r.status + ": " + (await r.text()).slice(0, 300));
  const j = await r.json(); return BigInt((j.data ?? j).buyAmount);
}
async function quote(sell, buy, amount) {
  const base = { chainId: CHAIN, sellToken: TOK[sell], buyToken: TOK[buy], sellAmount: amount.toString(), taker: AGENT };
  let body, headers = { "Content-Type": "application/json" };
  if (TEXTILE_KEY) { headers.Authorization = "Bearer " + TEXTILE_KEY; body = base; }
  else {
  const issuedAt = Date.now(), nonce = "0x" + randomBytes(32).toString("hex");
  const signature = await account.signTypedData({
    domain: { name: "Textile Taker Control", version: "1", chainId: CHAIN },
    types: { TakerControl: [{ name: "taker", type: "address" }, { name: "chainId", type: "uint256" }, { name: "nonce", type: "bytes32" }, { name: "issuedAt", type: "uint256" }] },
    primaryType: "TakerControl", message: { taker: AGENT, chainId: BigInt(CHAIN), nonce, issuedAt: BigInt(issuedAt) },
  });
  body = { ...base, takerProof: { nonce, issuedAt, signature } };
  }
  const res = await fetch(API + "/rfq/request", { method: "POST", headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(75000) });
  const text = await res.text();
  if (!res.ok) throw new Error("Textile quote HTTP " + res.status + ": " + text.slice(0, 500));
  const d = JSON.parse(text).data, q = d.quote, tx = d.transactions, bad = [];
  if (!same(q.taker, AGENT)) bad.push("taker");
  if (!same(q.spender, REACTOR) || !same(q.reactor, REACTOR) || !same(tx.swap.to, REACTOR)) bad.push("reactor");
  if (!same(tx.approval.to, TOK[sell])) bad.push("approval token");
  if (String(tx.swap.value) !== "0") bad.push("native value");
  if (BigInt(q.sellAmount) !== amount) bad.push("sell amount");
  const cancel = async () => { try { await fetch(API + "/rfq/" + d.rfqId + "/cancel", { method: "POST", headers: { "X-Rfq-Claim": d.claimToken } }); } catch {} };
  if (bad.length) { await cancel(); throw new Error("Textile quote failed checks: " + bad.join(", ")); }
  return { d, buy: BigInt(q.buyAmount), swap: tx.swap, cancel };
}

// ---------- settle one repayment ----------
const T = (c, to, amt) => ({ to: TOK[c], data: encodeFunctionData({ abi: erc20, functionName: "transfer", args: [to, amt] }) });
async function settle(p) {
  const { terms, pay, R, borrower, inTx } = p, { lender, unit, rcv } = terms;
  const value = toRaw(terms.value, TOKENS[unit].dec);
  const loc = terms.local;
  const rate = Number(await preview("USD", loc, 1000000n)) / 10 ** TOKENS[loc].dec;   // local units per 1 USD
  const need = unit === rcv ? value : convRaw(value, unit, rcv, rate);
  console.log(`\nLoan ${terms.id}: agreed ${terms.value} ${unit === "USD" ? "dollars" : loc} of value. Lender ${lender} receives ${SYM[rcv]}.`);
  console.log(`Received ${fmt(R, pay)} from ${borrower}. Live rate $1 = ${rate.toFixed(4)} ${loc}. Lender is owed ${fmt(need, rcv)}.`);

  let calls = [], plan = [], q = null, give, spend = Object.fromEntries(Object.keys(TOKENS).map((k) => [k, 0n]));
  if (pay === rcv) {
    give = need < R ? need : R;
    const refund = R - give;
    calls.push(T(rcv, lender, give)); spend[rcv] += give; plan.push(`pay lender ${fmt(give, rcv)}`);
    if (refund > DUST[pay]) { calls.push(T(pay, borrower, refund)); spend[pay] += refund; plan.push(`return ${fmt(refund, pay)} to the borrower`); }
  } else {
    const all = await preview(pay, rcv, R);
    const S = all <= need ? R : (() => { const s = (R * need * 1003n) / (all * 1000n) + 1n; return s < R ? s : R; })();
    plan.push(`convert ${fmt(S, pay)} to about ${fmt((all * S) / R, rcv)} on Textile FX`);
    if (!AUTO && !(await ask(plan, null))) return false;
    q = await quote(pay, rcv, S);
    give = q.buy < need ? q.buy : need;
    const extra = q.buy - give, refund = R - S;
    calls.push({ to: TOK[pay], data: encodeFunctionData({ abi: erc20, functionName: "approve", args: [REACTOR, S] }) }); spend[pay] += S;
    calls.push({ to: q.swap.to, data: q.swap.data + sfx.slice(2) });
    calls.push(T(rcv, lender, give)); spend[rcv] += give;
    plan = [`convert ${fmt(S, pay)} to ${fmt(q.buy, rcv)} on Textile FX (quote ${q.d.rfqId})`, `pay lender ${fmt(give, rcv)}`];
    if (extra > DUST[rcv]) { calls.push(T(rcv, borrower, extra)); spend[rcv] += extra; plan.push(`return ${fmt(extra, rcv)} to the borrower`); }
    if (refund > DUST[pay]) { calls.push(T(pay, borrower, refund)); spend[pay] += refund; plan.push(`return ${fmt(refund, pay)} to the borrower`); }
  }
  if (give < need) console.log(`NOTE: the borrower sent too little. The lender gets ${fmt(give, rcv)}, short by ${fmt(need - give, rcv)}.`);
  for (const c of Object.keys(TOKENS)) if (spend[c] > CAP[c]) { if (q) await q.cancel(); console.log(`STOP: this needs ${fmt(spend[c], c)}, above the agent's daily cap of ${fmt(CAP[c], c)}. Nothing sent. Return the money by hand.`); return false; }
  if (!AUTO && !q && !(await ask(plan, null))) return false;
  console.log("Sending in one transaction:\n  - " + plan.join("\n  - "));

  let result;
  try { result = await client.execute({ session, calls, feeToken: NATIVE_TOKEN }); }
  catch (e) { if (q) await q.cancel(); console.log("execute failed:", e instanceof Error ? e.message : String(e)); return false; }
  const hash = result.transactionHash;
  let tag = null, inTag = null;
  try { tag = await verifyTx({ client: pub, hash }); } catch (e) { tag = { error: String(e) }; }
  try { inTag = await verifyTx({ client: pub, hash: inTx }); } catch (e) { inTag = { error: String(e) }; }
  if (q && hash) { try { await fetch(API + "/rfq/" + q.d.rfqId + "/submit", { method: "POST", headers: { "Content-Type": "application/json", "X-Rfq-Claim": q.d.claimToken }, body: JSON.stringify({ txHash: hash }) }); } catch {} }
  console.log("status:", result.status, "| tagged:", !!(tag && tag.codes && tag.codes.includes(TAG)));
  console.log("Even Agent's transaction: https://celoscan.io/tx/" + hash);
  const ts = Date.now();
  writeFileSync(`.evidence/celo-repay-in-${ts}.json`, plain({ loan: terms.id, transactionHash: inTx, borrower, token: SYM[pay], amount: formatUnits(R, TOKENS[pay].dec), tag: inTag }) + "\n");
  writeFileSync(`.evidence/celo-settle-${ts}.json`, plain({ loan: terms.id, transactionHash: hash, status: result.status, lender, paid: fmt(give, rcv), owed: fmt(need, rcv), rate, local: loc, steps: plan, rfqId: q ? q.d.rfqId : null, tag }) + "\n");
  return result.status === "success" || !!hash;
}
// ---------- send the money back to the sender when it cannot be converted ----------
async function refund(pay, R, to, inTx, why) {
  console.log(`Returning ${fmt(R, pay)} to ${to} (${why}).`);
  if (R > CAP[pay]) { console.log(`STOP: above the agent's daily cap of ${fmt(CAP[pay], pay)}. Return it by hand.`); return false; }
  try {
    const result = await client.execute({ session, calls: [T(pay, to, R)], feeToken: NATIVE_TOKEN });
    console.log("status:", result.status);
    console.log("Return transaction: https://celoscan.io/tx/" + result.transactionHash);
    writeFileSync(`.evidence/celo-refund-${Date.now()}.json`, plain({ transactionIn: inTx, transactionHash: result.transactionHash, to, returned: fmt(R, pay), why, status: result.status }) + "\n");
    return result.status === "success" || !!result.transactionHash;
  } catch (e) { console.log("return failed:", e instanceof Error ? e.message : String(e)); return false; }
}

// ---------- cash-out: convert what was sent, send the result to the recipient ----------
async function swapOut(p) {
  const { terms, pay, R, borrower, inTx } = p, buy = terms.buy, lend = terms.kind === "lend";
  if (pay === buy) { console.log("Ignored: the request asks for the same token.", inTx); return "ignore"; }
  if (lend) console.log(`\nLoan ${terms.id}: lender ${borrower} sent ${fmt(R, pay)} to be converted to ${SYM[buy]} and sent to the borrower ${terms.to}. Agreed value: ${terms.value} ${terms.buy}.`);
  else console.log(`\nCash-out: ${borrower} sent ${fmt(R, pay)} to be converted to ${SYM[buy]} and sent to ${terms.to}.`);
  if (R > CAP[pay]) { console.log(`STOP: ${fmt(R, pay)} is above the agent's daily cap of ${fmt(CAP[pay], pay)}. Nothing sent. Return the money by hand.`); return false; }
  let all; try { all = await preview(pay, buy, R); } catch (e) { console.log("Textile preview failed:", e instanceof Error ? e.message : String(e)); return false; }
  const plan = [`convert ${fmt(R, pay)} to about ${fmt(all, buy)} on Textile FX`, `send it to ${terms.to}`];
  if (!AUTO && !(await ask(plan))) return false;
  let q; try { q = await quote(pay, buy, R); } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    console.log("Textile quote failed:", m);
    if (/below the RFQ minimum/i.test(m)) return await refund(pay, R, borrower, inTx, "below Textile FX's minimum size");
    return false;
  }
  if (q.buy > CAP[buy]) { await q.cancel(); console.log(`STOP: the result ${fmt(q.buy, buy)} is above the agent's daily cap. Nothing sent. Return the money by hand.`); return false; }
  const calls = [
    { to: TOK[pay], data: encodeFunctionData({ abi: erc20, functionName: "approve", args: [REACTOR, R] }) },
    { to: q.swap.to, data: q.swap.data + sfx.slice(2) },
    T(buy, terms.to, q.buy),
  ];
  console.log(`Sending in one transaction:\n  - convert ${fmt(R, pay)} to ${fmt(q.buy, buy)} on Textile FX (quote ${q.d.rfqId})\n  - send ${fmt(q.buy, buy)} to ${terms.to}`);
  let result;
  try { result = await client.execute({ session, calls, feeToken: NATIVE_TOKEN }); }
  catch (e) { await q.cancel(); console.log("execute failed:", e instanceof Error ? e.message : String(e)); return false; }
  const hash = result.transactionHash;
  let tag = null; try { tag = await verifyTx({ client: pub, hash }); } catch (e) { tag = { error: String(e) }; }
  if (hash) { try { await fetch(API + "/rfq/" + q.d.rfqId + "/submit", { method: "POST", headers: { "Content-Type": "application/json", "X-Rfq-Claim": q.d.claimToken }, body: JSON.stringify({ txHash: hash }) }); } catch {} }
  console.log("status:", result.status, "| tagged:", !!(tag && tag.codes && tag.codes.includes(TAG)));
  console.log("Even Agent's transaction: https://celoscan.io/tx/" + hash);
  writeFileSync(`.evidence/celo-${lend ? "lend" : "cashout"}-${Date.now()}.json`, plain({ loan: lend ? terms.id : undefined, agreedValue: lend ? terms.value : undefined, transactionIn: inTx, transactionHash: hash, from: borrower, to: terms.to, sold: fmt(R, pay), received: fmt(q.buy, buy), rfqId: q.d.rfqId, status: result.status, tag }) + "\n");
  return result.status === "success" || !!hash;
}
async function ask(plan) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = await rl.question("Plan:\n  - " + plan.join("\n  - ") + "\nType YES to go ahead: "); rl.close();
  if (a.trim() !== "YES") { console.log("Skipped. Run again to retry this repayment."); return false; }
  return true;
}

// ---------- watch ----------
console.log("Even Agent settler. Agent wallet:", AGENT, AUTO ? "(auto)" : "(asks before each settlement)");
if (state.next === null) state.next = Number(await pub.getBlockNumber()) - 200;
for (;;) {
  let stuck = null;
  try {
    const latest = Number(await pub.getBlockNumber());
    while (state.next <= latest) {
      const to = Math.min(latest, state.next + 2000);
      const logs = await pub.getLogs({ address: Object.values(TOK), event: TRANSFER, args: { to: AGENT }, fromBlock: BigInt(state.next), toBlock: BigInt(to) });
      for (const log of logs) {
        if (state.done.includes(log.transactionHash)) continue;
        const tx = await pub.getTransaction({ hash: log.transactionHash });
        const terms = tx && same(tx.to, log.address) ? readTerms(tx.input) : null;
        if (!terms) continue;                                   // not an Even repayment (for example a Textile swap output)
        if ((terms.kind === "swap" || terms.kind === "lend") && same(terms.to, AGENT)) { console.log("Ignored: cash-out to the agent itself.", log.transactionHash); state.done.push(log.transactionHash); save(); continue; }
        if (terms.bad) { console.log("Ignored a repayment with unreadable terms:", log.transactionHash, terms.bad); state.done.push(log.transactionHash); save(); continue; }
        if (!terms.kind && (same(terms.lender, AGENT) || same(terms.lender, log.args.from))) { console.log("Ignored: lender is the agent or the borrower.", log.transactionHash); state.done.push(log.transactionHash); save(); continue; }
        const ok = (terms.kind === "swap" || terms.kind === "lend")
          ? await swapOut({ terms, pay: codeOf(log.address), R: log.args.value, borrower: log.args.from, inTx: log.transactionHash })
          : await settle({ terms, pay: codeOf(log.address), R: log.args.value, borrower: log.args.from, inTx: log.transactionHash });
        if (ok) { state.done.push(log.transactionHash); save(); }
        else { console.log("Not settled. It will be offered again on the next pass."); stuck = Number(log.blockNumber); break; }
      }
      if (stuck !== null) { state.next = stuck; save(); break; }
      state.next = to + 1; save();
    }
  } catch (e) { console.log("watch error (will retry):", e instanceof Error ? e.message : String(e)); }
  await new Promise((s) => setTimeout(s, 15000));
}
