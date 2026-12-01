// Builds the public proof list from the agent's saved evidence files (never typed by hand).
// Run from the repo folder:  node agent/make-proof.mjs
// Reads  agent/.evidence/*.json  (stays private, ignored by git)
// Checks every hash on Celo mainnet, then writes:
//   app/proof.json  (labels, hashes and tag codes only, no keys)
//   the "Proof" table in SUBMISSION.md, between the PROOF markers
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EVIDENCE = join(root, "agent", ".evidence");
const RPC = "https://forno.celo.org";
const isHash = (h) => typeof h === "string" && /^0x[0-9a-fA-F]{64}$/.test(h);
const kinds = [
  ["celo-textile-swap-", "Tagged Textile FX conversion: USD₮ to cNGN, sent by the agent under its session key"],
  ["celo-tagged-test-", "Tagged payment sent by the agent under its session key"],
  ["celo-grant-", "Session key granted to the agent wallet (Altana)"],
  ["celo-repay-in-", "Loan repayment sent by a borrower to Even Agent"],
  ["celo-settle-", "Even Agent paid the lender the agreed value"],
];
const ALL = ["celo-repay-in-", "celo-settle-"];   // every loan counts, not just the latest

function findHash(j) {
  for (const k of ["transactionHash", "txHash", "hash", "grantTx", "transaction"]) if (isHash(j[k])) return j[k];
  for (const v of Object.values(j)) if (v && typeof v === "object") { const h = findHash(v); if (h) return h; }
  return null;
}
async function receipt(hash) {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) });
  return (await r.json()).result;
}

let files = [];
try { files = (await readdir(EVIDENCE)).filter((f) => f.endsWith(".json")).sort(); }
catch { console.log("No agent/.evidence folder found. Run this from the repo folder."); process.exit(1); }
console.log("Evidence files found:"); files.forEach((f) => console.log("  " + f));

const out = [];
for (const [prefix, label] of kinds) {
  const mine = files.filter((f) => f.startsWith(prefix));
  if (!mine.length) { console.log("Missing: " + prefix + "*"); continue; }
  for (const file of ALL.includes(prefix) ? mine : [mine[mine.length - 1]]) {
  const j = JSON.parse(await readFile(join(EVIDENCE, file), "utf8"));
  const hash = findHash(j);
  if (!hash) { console.log("No valid 66-character hash in " + file); continue; }
  const rc = await receipt(hash);
  const ok = rc && rc.status === "0x1";
  console.log((ok ? "OK      " : "FAILED  ") + label + "\n        " + hash + (rc ? "  block " + parseInt(rc.blockNumber, 16) : "  (not found on Celo)"));
  if (!ok) continue;
  out.push({ label, hash, block: parseInt(rc.blockNumber, 16), codes: j.tag && Array.isArray(j.tag.codes) ? j.tag.codes : null, wallet: j.borrower || null });
  }
}
if (!out.length) { console.log("Nothing confirmed. Files not changed."); process.exit(1); }

await writeFile(join(root, "app", "proof.json"), JSON.stringify({ proof: out }, null, 2) + "\n");
const rows = out.map((p, i) => `| ${i + 1} | ${p.label} | ${p.wallet ? "Borrower `" + p.wallet + "`" : "Even Agent `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`"} | [${p.hash.slice(0, 10)}…${p.hash.slice(-6)}](https://celoscan.io/tx/${p.hash}) | ${p.codes ? p.codes.join(", ") : "untagged"} | ${p.wallet ? "Check" : "No (team)"} |`).join("\n");
const table = "<!-- PROOF START -->\n| # | What | Wallet | Celoscan | Tag codes | Independent user? |\n|---|---|---|---|---|---|\n" + rows + "\n<!-- PROOF END -->";
const subPath = join(root, "SUBMISSION.md");
const sub = await readFile(subPath, "utf8");
if (!/<!-- PROOF START -->[\s\S]*<!-- PROOF END -->/.test(sub)) { console.log("SUBMISSION.md has no PROOF markers. Use the new SUBMISSION.md."); process.exit(1); }
await writeFile(subPath, sub.replace(/<!-- PROOF START -->[\s\S]*<!-- PROOF END -->/, table));
console.log("\nWrote app/proof.json and the Proof table in SUBMISSION.md (" + out.length + " transactions).");
