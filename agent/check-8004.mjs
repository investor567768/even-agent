// Read-only: asks the ERC-8004 identity registry on Celo whether Even Agent is registered,
// and finds its agent ID. Sends nothing, needs no keys.
// Run from the repo folder:  node agent/check-8004.mjs
// Add --write to put the agent ID and mint link into SUBMISSION.md.
const RPC = "https://forno.celo.org";
const REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
const AGENT = "0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783";
const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const pad = (a) => "0x" + a.slice(2).toLowerCase().padStart(64, "0");

async function rpc(method, params) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
    } catch (e) { if (i === 2) throw e; await new Promise((s) => setTimeout(s, 1500)); }
  }
}

const bal = BigInt(await rpc("eth_call", [{ to: REGISTRY, data: "0x70a08231" + pad(AGENT).slice(2) }, "latest"]));
console.log("Agent wallet : " + AGENT);
console.log("Identities   : " + bal);
if (bal === 0n) { console.log("\nNOT REGISTERED. Even Agent has no ERC-8004 identity yet."); process.exit(0); }

// Find the agent ID from the mint (Transfer from 0x0 to the agent), searching back from now.
const latest = parseInt(await rpc("eth_blockNumber", []), 16);
const STEP = 5000, MAX_BACK = 600000;
let found = null;
for (let to = latest; to > latest - MAX_BACK && !found; to -= STEP) {
  const from = Math.max(0, to - STEP + 1);
  const logs = await rpc("eth_getLogs", [{ address: REGISTRY, fromBlock: "0x" + from.toString(16), toBlock: "0x" + to.toString(16), topics: [TRANSFER, null, pad(AGENT)] }]);
  if (logs.length) found = logs[logs.length - 1];
  process.stdout.write(".");
}
console.log("");
if (!found) { console.log("Registered, but the mint was not found in the last " + MAX_BACK + " blocks. Tell Claude."); process.exit(0); }
const id = BigInt(found.topics[3]);
const owner = "0x" + (await rpc("eth_call", [{ to: REGISTRY, data: "0x6352211e" + id.toString(16).padStart(64, "0") }, "latest"])).slice(26);
console.log("REGISTERED");
console.log("Agent ID     : " + id);
console.log("Owner now    : " + owner + (owner.toLowerCase() === AGENT.toLowerCase() ? "  (matches Even Agent)" : "  (DOES NOT MATCH)"));
console.log("Mint tx      : https://celoscan.io/tx/" + found.transactionHash);

if (process.argv.includes("--write") && owner.toLowerCase() === AGENT.toLowerCase()) {
  const { readFile, writeFile } = await import("node:fs/promises");
  const { join, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const path = join(dirname(fileURLToPath(import.meta.url)), "..", "SUBMISSION.md");
  let s = await readFile(path, "utf8");
  const line = `- ERC-8004 agent ID: ${id} (registry ${REGISTRY}, owner ${AGENT}, registered in https://celoscan.io/tx/${found.transactionHash})`;
  s = s.replace(/^- ERC-8004 agent ID:.*$/m, line).replace("- [ ] ERC-8004 registered (add the agent ID above)", "- [x] ERC-8004 registered (agent ID above)");
  await writeFile(path, s);
  console.log("\nWrote the agent ID into SUBMISSION.md");
}
