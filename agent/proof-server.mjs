// Even Agent: live proof page. Serves GET /proof as JSON, built from the agent's own saved records (.evidence).
// Only transactions the agent handled are listed, each checked on Celo. Wallets are never watched.
// Team wallets (our own testing) are listed apart, under "team". Everything else counts as an outside user.
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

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
const receipts = new Map();   // hash -> { ok, block }   (only settled answers are kept)
async function receipt(hash) {
  if (receipts.has(hash)) return receipts.get(hash);
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) });
  const rc = (await r.json()).result;
  if (!rc) return null;   // not found yet: try again next time
  const v = { ok: rc.status === "0x1", block: parseInt(rc.blockNumber, 16) };
  receipts.set(hash, v); return v;
}
async function build() {
  const files = (await readdir(EVIDENCE)).filter((f) => f.endsWith(".json")).sort();
  const proof = [], team = [], seen = new Set();
  for (const [prefix, label, all] of kinds) {
    const mine = files.filter((f) => f.startsWith(prefix));
    for (const file of all ? mine : mine.slice(-1)) {
      let j; try { j = JSON.parse(await readFile(join(EVIDENCE, file), "utf8")); } catch { continue; }
      const hash = findHash(j); if (!hash || seen.has(hash.toLowerCase())) continue;
      let rc; try { rc = await receipt(hash); } catch { continue; }
      if (!rc || !rc.ok) continue;
      seen.add(hash.toLowerCase());
      const isTeam = !AGENT_OWN.has(prefix) && TEAM_WALLETS.some((w) => JSON.stringify(j).toLowerCase().includes(w));
      const text = (typeof label === "function" ? label(j) : label) + (isTeam ? " (team wallet)" : AGENT_OWN.has(prefix) ? " (agent's own test)" : "");
      (isTeam ? team : proof).push({ label: text, hash, block: rc.block, codes: j.tag && Array.isArray(j.tag.codes) ? j.tag.codes : null, team: isTeam });
    }
  }
  const byBlock = (a, b) => b.block - a.block;
  return { proof: proof.sort(byBlock), team: team.sort(byBlock), updated: new Date().toISOString() };
}
let cache = null, at = 0, running = null;
async function current() {
  if (cache && Date.now() - at < 30000) return cache;
  if (!running) running = build().then((v) => { cache = v; at = Date.now(); return v; }).catch((e) => { console.log("Proof page: could not refresh:", e.message); return cache || { proof: [], team: [], updated: null }; }).finally(() => { running = null; });
  return running;
}
export function startProofServer() {
  const port = process.env.PORT || 8080;
  createServer(async (req, res) => {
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
