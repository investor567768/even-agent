// Builds the public proof list from the agent's saved evidence files (never typed by hand).
// Run from the repo folder:  node agent/make-proof.mjs
// Reads  agent/.evidence/*.json  (stays private, ignored by git)
// Checks every hash on Celo mainnet, then writes:
//   app/proof.json  (labels, hashes and tag codes only, no keys), newest first
//   the "Proof" table in SUBMISSION.md, between the PROOF markers
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EVIDENCE = join(root, "agent", ".evidence");
const RPC = "https://forno.celo.org";
const isHash = (h) => typeof h === "string" && /^0x[0-9a-fA-F]{64}$/.test(h);
// Wallets run by the team (own testing). Any evidence that involves one of these is marked as team, never as an independent user.
const TEAM_WALLETS = ["0x057c4F6017684a3C82269e20451641a9Aef3DC19", "0x9cD2b6A284bCeFD4788728bCD60326eb0CBA3c7A"].map((a) => a.toLowerCase());
// Team = involves one of the team wallets. Team rows stay out of the public activity list (app/proof.json "proof") and go to "team" in the same file and to the README/SUBMISSION table.
const isTeam = (j) => { const t = JSON.stringify(j).toLowerCase(); return TEAM_WALLETS.some((w) => t.includes(w)); };
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();

// prefix, label (string or function of the evidence), whether every file counts or only the latest
const kinds = [
  ["celo-textile-swap-", "Tagged Textile FX conversion: USD₮ to cNGN, sent by the agent under its session key", false],
  ["celo-tagged-test-", "Tagged payment sent by the agent under its session key", false],
  ["celo-grant-", "Session key granted to the agent wallet (Altana)", false],
  ["celo-lend-", (j) => j.sold && j.received ? "Loan sent to Even Agent and converted: " + clean(j.sold) + " to " + clean(j.received) : "Loan sent to Even Agent and converted", true],
  ["celo-cashout-", (j) => j.sold && j.received ? "Converted by the agent: " + clean(j.sold) + " to " + clean(j.received) : "Converted by the agent (cash-out)", true],
  ["celo-repay-in-", "Loan repayment sent by a borrower to Even Agent", true],
  ["celo-settle-", "Even Agent paid the lender the agreed value", true],
];

function findHash(j) {
  for (const k of ["transactionHash", "txHash", "hash", "grantTx", "transaction"]) if (isHash(j[k])) return j[k];
  for (const v of Object.values(j)) if (v && typeof v === "object") { const h = findHash(v); if (h) return h; }
  return null;
}
async function receipt(hash) {
  for (let i = 1; i <= 5; i++) {
    try {
      const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(60000),
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) });
      return (await r.json()).result;
    } catch (e) { console.log("  network slow, retry " + i + " of 5..."); await new Promise((s) => setTimeout(s, 2000)); }
  }
  throw new Error("Could not reach Celo (forno.celo.org) for " + hash + ". Check the connection and run again.");
}

let files = [];
try { files = (await readdir(EVIDENCE)).filter((f) => f.endsWith(".json")).sort(); }
catch { console.log("No agent/.evidence folder found. Run this from the repo folder."); process.exit(1); }
console.log(files.length + " evidence files found.");

const out = [];
const teamOut = [];
const seen = new Set();
for (const [prefix, label, all] of kinds) {
  const mine = files.filter((f) => f.startsWith(prefix));
  if (!mine.length) { console.log("None yet: " + prefix + "*"); continue; }
  for (const file of all ? mine : [mine[mine.length - 1]]) {
    let j; try { j = JSON.parse(await readFile(join(EVIDENCE, file), "utf8")); } catch { console.log("Unreadable: " + file); continue; }
    const hash = findHash(j);
    if (!hash || seen.has(hash.toLowerCase())) continue;
    const team = isTeam(j);
    const text = (typeof label === "function" ? label(j) : label) + (team ? " (team wallet)" : !j.borrower ? " (agent's own test)" : "");
    const rc = await receipt(hash);
    const ok = rc && rc.status === "0x1";
    console.log((ok ? "OK      " : "FAILED  ") + text + "\n        " + hash + (rc ? "  block " + parseInt(rc.blockNumber, 16) : "  (not found on Celo)"));
    if (!ok) continue;
    seen.add(hash.toLowerCase());
    (team ? teamOut : out).push({ label: text, hash, block: parseInt(rc.blockNumber, 16), codes: j.tag && Array.isArray(j.tag.codes) ? j.tag.codes : null, wallet: j.borrower || null, team });
  }
}
if (!out.length && !teamOut.length) { console.log("Nothing confirmed. Files not changed."); process.exit(1); }
out.sort((a, b) => b.block - a.block);   // newest first
teamOut.sort((a, b) => b.block - a.block);

await writeFile(join(root, "app", "proof.json"), JSON.stringify({ proof: out, team: teamOut }, null, 2) + "\n");
const rows = [...out, ...teamOut].map((p, i) => `| ${i + 1} | ${p.label} | ${p.wallet ? "Borrower `" + p.wallet + "`" : "Even Agent `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`"} | [${p.hash.slice(0, 10)}…${p.hash.slice(-6)}](https://celoscan.io/tx/${p.hash}) | ${p.codes ? p.codes.join(", ") : "untagged"} | ${p.team ? "No (team wallet)" : !p.wallet ? "No (agent's own)" : "Check"} |`).join("\n");
const table = "<!-- PROOF START -->\n| # | What | Wallet | Celoscan | Tag codes | Independent user? |\n|---|---|---|---|---|---|\n" + rows + "\n<!-- PROOF END -->";
const subPath = join(root, "SUBMISSION.md");
const sub = await readFile(subPath, "utf8");
if (!/<!-- PROOF START -->[\s\S]*<!-- PROOF END -->/.test(sub)) { console.log("SUBMISSION.md has no PROOF markers. Use the new SUBMISSION.md."); process.exit(1); }
await writeFile(subPath, sub.replace(/<!-- PROOF START -->[\s\S]*<!-- PROOF END -->/, table));
console.log("\nWrote app/proof.json and the Proof table in SUBMISSION.md (" + out.length + " in the public list, " + teamOut.length + " team, newest first).");
