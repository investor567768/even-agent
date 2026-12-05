// Even Agent: Altana session-key demo on Celo mainnet (for the Altana Smart Agentic Wallets track).
// Shows, with transaction hashes, that a session key is limited and revocable:
//   1. the wallet owner GRANTS a new, tiny demo session key (its own allowlist, cap and 1-day expiry)
//   2. the demo key makes one ALLOWED call (USD-T approve of 0 to the Textile reactor: harmless, moves no money)
//   3. the demo key tries a call OUTSIDE its allowlist (cNGN approve): the wallet refuses it
//   4. the owner REVOKES the demo key in one transaction
//   5. the demo key tries the allowed call again: the wallet refuses it
// The live agent key is not touched: this uses a separate, new key that exists only for this demo.
// Run from C:\Users\Chrysolite ITZ\Even\agent:  node altana-demo.mjs            (shows the plan, sends nothing)
//                                               node altana-demo.mjs --send     (asks YES, then runs on mainnet)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import readline from "node:readline/promises";
import { createClient, CELO, NATIVE_TOKEN, signerFromPrivateKey, serializeSession, deserializeSession } from "@altananetwork/sdk";
import { createPublicClient, http, encodeFunctionData, formatEther, parseEther, parseAbi } from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";

const TAG = "celo_ebbe2cd69837";
const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const CNGN = "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f";
const REACTOR = "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3";
const SEND = process.argv.includes("--send");
const plain = (v) => JSON.stringify(v, (_, x) => (typeof x === "bigint" ? x.toString() : x), 2);
const short = (e) => String(e?.shortMessage || e?.message || e).replace(/\s+/g, " ").slice(0, 300);
const scan = (h) => "https://celoscan.io/tx/" + h;

const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => l.trim().split("=")));
const owner = privateKeyToAccount(env.ADMIN_PRIVATE_KEY).address;
const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org", { timeout: 60000, retryCount: 6, retryDelay: 1500 }) });
if ((await pub.getChainId()) !== 42220) throw new Error("not Celo mainnet");
console.log("Agent wallet:", owner, "| CELO:", formatEther(await pub.getBalance({ address: owner })));

const client = createClient({ chains: [CELO], appCode: ["even", TAG], agentIdentity: false });
const admin = signerFromPrivateKey(env.ADMIN_PRIVATE_KEY);
const wallet = await client.createWallet({ signer: admin });
if (wallet.address.toLowerCase() !== owner.toLowerCase()) throw new Error("wallet address mismatch");

const erc20 = parseAbi(["function approve(address,uint256) returns (bool)"]);
const allowedCall = { to: USDT, data: encodeFunctionData({ abi: erc20, functionName: "approve", args: [REACTOR, 0n] }) };
const blockedCall = { to: CNGN, data: encodeFunctionData({ abi: erc20, functionName: "approve", args: [REACTOR, 0n] }) };
const permissions = {
  calls: [{ to: USDT, signature: "approve(address,uint256)" }],
  spend: [{ token: USDT, limit: 100000n, period: "day" }],   // 0.10 USD-T per day
};
const expiry = Math.floor(Date.now() / 1000) + 86400;   // 1 day
const feeSpendLimit = parseEther("0.5");

console.log(`
--- PLAN (Celo mainnet) ---
New demo session key: may call ONLY approve() on USD-T, spend cap 0.10 USD-T per day, 0.5 CELO of relay fees, expires in 1 day.
1. Grant the demo key                        (owner signs, one transaction)
2. Allowed call: USD-T approve(reactor, 0)   (expected: succeeds, moves no money)
3. Blocked call: cNGN approve(reactor, 0)    (expected: refused, cNGN is not on the allowlist)
4. Revoke the demo key                       (owner signs, one transaction)
5. Allowed call again after revoke           (expected: refused)
The live agent key is not touched. Expected cost: under about 1.5 CELO in relay fees.`);
if (!SEND) { console.log("\nDRY RUN: nothing sent. To run it: node altana-demo.mjs --send"); process.exit(0); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ok = (await rl.question("\nType YES to run the demo on Celo mainnet: ")).trim() === "YES"; rl.close();
if (!ok) { console.log("Cancelled. Nothing sent."); process.exit(0); }

const demoKey = generatePrivateKey();   // used only here, never saved
const out = { wallet: owner, tag: TAG, demoSessionKey: privateKeyToAccount(demoKey).address, permissions, expiry, steps: [] };
const step = (name, expected, r) => { const s = { step: name, expected, ...r }; out.steps.push(s); console.log("\n" + name + ":", plain(s)); return s; };

// 1. grant
let session;
try {
  const g = await client.grantSession({ wallet, signer: admin, permissions, expiry, sessionSigner: signerFromPrivateKey(demoKey), feeToken: NATIVE_TOKEN, feeSpendLimit });
  session = deserializeSession(serializeSession(g), signerFromPrivateKey(demoKey));
  step("1 grant", "granted", { status: g.status, transactionHash: g.transactionHash, explorer: g.transactionHash ? scan(g.transactionHash) : null });
} catch (e) { step("1 grant", "granted", { status: "error", error: short(e) }); console.log("STOP: the grant failed, so nothing else was tried."); save(); process.exit(1); }

// 2. allowed call
async function tryCall(name, expected, calls) {
  try {
    const r = await client.execute({ session, calls, feeToken: NATIVE_TOKEN });
    return step(name, expected, { status: r.status, transactionHash: r.transactionHash, explorer: r.transactionHash ? scan(r.transactionHash) : null });
  } catch (e) { return step(name, expected, { status: "refused", error: short(e) }); }
}
await tryCall("2 allowed call", "success", allowedCall);
// 3. outside the allowlist
await tryCall("3 call outside the allowlist", "refused", blockedCall);
// 4. revoke
try {
  const r = await client.revokeSession({ wallet, signer: admin, session, feeToken: NATIVE_TOKEN });
  step("4 revoke", "revoked", { status: r.status, transactionHash: r.transactionHash, explorer: r.transactionHash ? scan(r.transactionHash) : null });
} catch (e) { step("4 revoke", "revoked", { status: "error", error: short(e) }); }
// 5. after revoke
await tryCall("5 allowed call after revoke", "refused", allowedCall);

save();
function save() {
  mkdirSync(".evidence", { recursive: true });
  const f = ".evidence/celo-altana-demo-" + Date.now() + ".json";
  writeFileSync(f, plain(out) + "\n");
  console.log("\nSaved:", f);
  console.log("\nSUMMARY");
  for (const s of out.steps) console.log(" -", s.step, "| expected:", s.expected, "| got:", s.status, s.transactionHash ? "| " + scan(s.transactionHash) : s.error ? "| " + s.error.slice(0, 120) : "");
}
console.log("CELO after:", formatEther(await pub.getBalance({ address: owner })));
