// Offline test: runs the live-feed server on saved sample records, with no network (the Celo check is refused).
// Run: npm test   (no keys, no .env, no internet needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
test("live feed lists the agent's records, separates team wallets and computes value kept", { timeout: 30000 }, async () => {
  const rpc = createServer((q, r) => r.end(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: 429, message: "refused" } }))).listen(0);
  await new Promise((r) => rpc.once("listening", r));
  const url = "http://127.0.0.1:" + rpc.address().port;
  Object.assign(process.env, { EVIDENCE_DIR: join(here, "fixtures/.evidence"), PROOF_RPC: url, PROOF_RPC_2: url, PORT: "0",
    RECEIPT_CACHE: join(tmpdir(), "even-test-receipts-" + process.pid + ".json") });
  const { startProofServer } = await import("../proof-server.mjs");
  const srv = startProofServer();
  await new Promise((r) => (srv.listening ? r() : srv.once("listening", r)));
  const j = await (await fetch("http://127.0.0.1:" + srv.address().port + "/proof")).json();
  srv.close(); rpc.close();
  assert.equal(j.proof.length, 3, "loan, repayment and settlement from outside wallets");
  assert.equal(j.team.length, 1, "the team wallet's conversion is listed apart");
  assert.ok(!JSON.stringify(j).includes("0x" + "5".repeat(64)), "a failed transaction is never listed");
  assert.equal(j.status.loansMade, 1);
  assert.equal(j.status.loansRepaid, 1);
  assert.equal(j.status.wallets, 2);
  assert.equal(j.status.kept.length, 1);
  assert.equal(j.status.kept[0].agreed, 13030);
});
