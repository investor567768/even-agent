// Even Agent: live proof page. Serves GET /proof as JSON, built from the agent's own saved records (.evidence).
// Only transactions the agent handled are listed, each checked on Celo. Wallets are never watched.
// Team wallets (our own testing) are listed apart, under "team". Everything else counts as an outside user.
// "status" sums those records for the agent status card: loans, conversions, volume, today's cap use, and value kept on repaid loans.
import { createServer } from "node:http";
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";

const EVIDENCE = process.env.EVIDENCE_DIR || ".evidence";
const RPC = process.env.PROOF_RPC || "https://forno.celo.org";
const TEAM_WALLETS = ["0x057c4F6017684a3C82269e20451641a9Aef3DC19", "0x9cD2b6A284bCeFD4788728bCD60326eb0CBA3c7A"].map((a) => a.toLowerCase());
const isHash = (h) => typeof h === "string" && /^0x[0-9a-fA-F]{64}$/.test(h);
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const AGENT_OWN = new Set(["celo-textile-swap-", "celo-tagged-test-", "celo-grant-"]);
// prefix, label, whether every file counts or only the latest
const kinds = [
  ["celo-textile-swap-", "Tagged Textile FX conversion: USD₮ to cNGN, sent by the agent under its session key", false],
  ["celo-tagged-test-", "Tagged payment sent by the agent under its session key", false],
  ["celo-grant-", "Session key granted to the agent wallet (Altana)", false],
  ["celo-lend-", (j) => j.sold && j.received ? "Loan sent to Even Agent and converted: " + clean(j.sold) + " to " + clean(j.received) : "Loan sent to Even Agent and converted", true],
  ["celo-cashout-", (j) => j.sold && j.received ? "Converted by the agent: " + clean(j.sold) + " to " + clean(j.received) : "Converted by the agent (cash-out)", true],
  ["celo-repay-in-", "Loan repayment sent by a borrower to Even Agent", true],
  ["celo-settle-", "Even Agent paid the lender the agreed value", true],
  ["celo-refund-", "Even Agent returned funds to the sender", true],
];
function findHash(j) {
  for (const k of ["transactionHash", "txHash", "hash", "grantTx", "transaction"]) if (isHash(j[k])) return j[k];
  for (const v of Object.values(j)) if (v && typeof v === "object") { const h = findHash(v); if (h) return h; }
  return null;
}
// Checked receipts are kept in memory and saved on the volume, so a restart never empties the list.
// Each check retries, and falls back to a second public Celo server if the first refuses.
const RPCS = [RPC, process.env.PROOF_RPC_2 || "https://celo.drpc.org"];
const CACHE_FILE = process.env.RECEIPT_CACHE || ".state/proof-receipts.json";
const receipts = new Map();   // hash -> { ok, block }   (only settled answers are kept)
let loaded = false, dirty = false;
async function loadCache() {
  if (loaded) return; loaded = true;
  try { for (const [h, v] of Object.entries(JSON.parse(await readFile(CACHE_FILE, "utf8")))) receipts.set(h, v); } catch {}
}
async function saveCache() {
  if (!dirty) return; dirty = false;
  try { await mkdir(dirname(CACHE_FILE), { recursive: true }); await writeFile(CACHE_FILE, JSON.stringify(Object.fromEntries(receipts))); } catch {}
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function ask(url, hash) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) });
  const j = await r.json();
  if (j.error || !("result" in j)) throw new Error("rpc refused");
  return j.result;   // null means the transaction is not found (yet)
}
async function receipt(hash) {
  if (receipts.has(hash)) return receipts.get(hash);
  let rc, answered = false;
  for (let i = 0; i < 2 && !answered; i++) {
    try { rc = await ask(RPCS[i % RPCS.length], hash); answered = true; } catch { await wait(400 * (i + 1)); }
  }
  if (!answered) throw new Error("no answer");
  if (!rc) return null;   // not found yet: try again next time
  const v = { ok: rc.status === "0x1", block: parseInt(rc.blockNumber, 16) };
  receipts.set(hash, v); dirty = true; return v;
}
const fileTime = (f) => { const m = /(\d{13})/.exec(f); return m ? Number(m[1]) : null; };
const amt = (s) => { const m = /(-?[\d,]*\.?\d+)\s*(\S+)?/.exec(String(s || "")); return m ? { n: parseFloat(m[1].replace(/,/g, "")), sym: m[2] || "" } : null; };
const isUSD = (a) => !!a && /^USD/i.test(a.sym);
const usdSide = (...xs) => { for (const x of xs) { const a = amt(x); if (isUSD(a)) return a.n; } return 0; };
const AGENT = "0x6fef5b8ff0d2a2f47b8e136d435335fbf6c0d783";
const CAP_USD = Number(process.env.CAP_USD || 150);   // the Altana session key's daily USD-T limit
const KIND = { "celo-lend-": "Loan paid out", "celo-cashout-": "Conversion", "celo-repay-in-": "Repayment received", "celo-settle-": "Lender paid", "celo-refund-": "Refund", "celo-textile-swap-": "Test conversion", "celo-tagged-test-": "Test payment", "celo-grant-": "Session key granted" };
const r2 = (x) => Math.round(x * 100) / 100;
// numbers for the agent status card, from the same checked records
function summarise(recs) {
  const out = recs.filter((r) => !r.team && !AGENT_OWN.has(r.prefix));
  const wallets = new Set();
  for (const r of out) for (const k of ["from", "to", "lender", "borrower"]) { const w = String(r.j[k] || "").toLowerCase(); if (/^0x[0-9a-f]{40}$/.test(w) && w !== AGENT && !TEAM_WALLETS.includes(w)) wallets.add(w); }
  let volume = 0;
  for (const r of out) {
    if (r.prefix === "celo-lend-" || r.prefix === "celo-cashout-") volume += usdSide(r.j.sold, r.j.received);
    if (r.prefix === "celo-settle-") volume += usdSide(r.j.paid);
  }
  const day = new Date(); day.setUTCHours(0, 0, 0, 0);
  let used = 0;
  for (const r of recs) if (r.at && r.at >= day.getTime()) {
    if (r.prefix === "celo-lend-" || r.prefix === "celo-cashout-") { const a = amt(r.j.sold); if (isUSD(a)) used += a.n; }
    if (r.prefix === "celo-settle-") used += usdSide(r.j.paid);
    if (r.prefix === "celo-refund-") used += usdSide(r.j.returned);
  }
  const last = recs.filter((r) => r.at).sort((a, b) => b.at - a.at)[0];
  // value kept: each repaid loan, agreed value against what the lender actually received
  const kept = [];
  for (const s of out.filter((r) => r.prefix === "celo-settle-")) {
    const l = recs.find((r) => r.prefix === "celo-lend-" && r.j.loan && r.j.loan === s.j.loan);
    const paid = amt(s.j.paid), rate = Number(s.j.rate);
    if (!l || !paid || !(rate > 0)) continue;
    const sold = amt(l.j.sold), got = amt(l.j.received), agreed = parseFloat(String(l.j.agreedValue || "").replace(/,/g, ""));
    const rateLoan = isUSD(sold) && got && sold.n > 0 ? got.n / sold.n : null;
    const inLocal = got && agreed > 0 && Math.abs(agreed - got.n) / got.n < 0.05;
    kept.push({ loan: s.j.loan, local: s.j.local || null, fixedIn: inLocal ? "local" : "USD", agreed: agreed > 0 ? agreed : null,
      paid: paid.n, paidSym: paid.sym, worthLocal: isUSD(paid) ? r2(paid.n * rate) : paid.n,
      rateLoan: rateLoan ? r2(rateLoan) : null, rateRepay: r2(rate), hash: s.hash });
  }
  return { online: true, last: last ? { kind: KIND[last.prefix] || "Transaction", at: last.at } : null,
    loansMade: out.filter((r) => r.prefix === "celo-lend-").length, loansRepaid: out.filter((r) => r.prefix === "celo-settle-").length,
    conversions: out.filter((r) => r.prefix === "celo-cashout-").length, wallets: wallets.size, volumeUSD: r2(volume),
    capUsedUSD: r2(used), capUSD: CAP_USD, kept };
}
async function build() {
  await loadCache();
  const files = (await readdir(EVIDENCE)).filter((f) => f.endsWith(".json")).sort();
  const proof = [], team = [], recs = [], seen = new Set();
  for (const [prefix, label, all] of kinds) {
    const mine = files.filter((f) => f.startsWith(prefix));
    for (const file of all ? mine : mine.slice(-1)) {
      let j; try { j = JSON.parse(await readFile(join(EVIDENCE, file), "utf8")); } catch { continue; }
      const hash = findHash(j); if (!hash || seen.has(hash.toLowerCase())) continue;
      // The agent writes a record only after it sent the transaction, with the relay's status.
      // The Celo check can only remove a transaction Celo says failed; a slow or refused check never hides a row.
      const st = String(j.status || "").toLowerCase();
      if (st && !["success", "granted", "confirmed"].includes(st)) continue;
      let rc = null; try { rc = await receipt(hash); } catch {}
      if (rc && !rc.ok) continue;
      seen.add(hash.toLowerCase());
      const isTeam = !AGENT_OWN.has(prefix) && TEAM_WALLETS.some((w) => JSON.stringify(j).toLowerCase().includes(w));
      const text = (typeof label === "function" ? label(j) : label) + (isTeam ? " (team wallet)" : AGENT_OWN.has(prefix) ? " (agent's own test)" : "");
      const at = fileTime(file);
      recs.push({ prefix, j, hash, team: isTeam, at });
      (isTeam ? team : proof).push({ label: text, hash, block: rc ? rc.block : null, at, codes: j.tag && Array.isArray(j.tag.codes) ? j.tag.codes : null, team: isTeam });
    }
  }
  await saveCache();
  const byBlock = (a, b) => (b.at || 0) - (a.at || 0) || (b.block || 0) - (a.block || 0);
  return { proof: proof.sort(byBlock), team: team.sort(byBlock), status: summarise(recs), updated: new Date().toISOString() };
}
let cache = null, at = 0, running = null;
async function current() {
  if (cache && Date.now() - at < 30000) return cache;
  if (!running) running = build().then((v) => { cache = v; at = Date.now(); return v; }).catch((e) => { console.log("Proof page: could not refresh:", e.message); return cache || { proof: [], team: [], updated: null }; }).finally(() => { running = null; });
  return running;
}
export function startProofServer() {
  const port = process.env.PORT || 8080;
  return createServer(async (req, res) => {
    try {
      const h = { "access-control-allow-origin": "*", "cache-control": "public, max-age=30", "content-type": "application/json; charset=utf-8" };
      const path = (req.url || "/").split("?")[0];
      if (req.method === "OPTIONS") { res.writeHead(204, h); return res.end(); }
      if (path === "/health") { res.writeHead(200, h); return res.end('{"ok":true}'); }
      if (path === "/proof" || path === "/") { res.writeHead(200, h); return res.end(JSON.stringify(await current())); }
      res.writeHead(404, h); res.end('{"error":"not found"}');
    } catch (e) { try { res.writeHead(500); res.end("error"); } catch {} }
  }).listen(Number(port), "0.0.0.0", () => console.log("Proof page listening on port", port));
}
