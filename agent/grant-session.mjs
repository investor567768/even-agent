// Even Agent: grants the agent its Altana session key on Celo mainnet (run by the wallet owner).
// This is the grant that is live now: daily caps of 150 USD-T, 250,000 cNGN, 900 wBRL, 550,000 wCOP, 275,000 wARS
// and 2,900,000 IDRX, an allowlist of approve/transfer on those six tokens plus the Textile FX reactor, and an expiry
// on 1 Jan 2027. Dry run by default; --send asks YES first. Revoking works the same way: see altana-demo.mjs.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import readline from "node:readline/promises";
import { createClient, CELO, NATIVE_TOKEN, signerFromPrivateKey, quoteGrantSession, formatQuoteLine, serializeSession } from "@altananetwork/sdk";
import { verifyTx } from "@celo/attribution-tags";
import { createPublicClient, http, formatEther, parseEther } from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

const TAG = "celo_ebbe2cd69837";
const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const CNGN = "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f";
const WBRL = "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0";
const WCOP = "0x8a1D45e102e886510e891d2Ec656a708991e2D76";
const WARS = "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D";
const IDRX = "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22";
const REACTOR = "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3";
const SEND = process.argv.includes("--send");
const FEE = ((process.argv.find((x) => x.startsWith("--fee=")) || "--fee=celo").slice(6)).toLowerCase();   // celo (default) | none | usdt | list
const plain = (v) => JSON.stringify(v, (_, x) => (typeof x === "bigint" ? x.toString() : x), 2);

const env = Object.fromEntries(readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => l.trim().split("=")));
const agent = privateKeyToAccount(env.ADMIN_PRIVATE_KEY).address;
const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org", { timeout: 60000, retryCount: 6, retryDelay: 1500 }) });
if ((await pub.getChainId()) !== 42220) throw new Error("not Celo mainnet");
const [nonce, code, bal] = await Promise.all([pub.getTransactionCount({ address: agent }), pub.getCode({ address: agent }), pub.getBalance({ address: agent })]);
const activated = !!code && code !== "0x";
console.log("agent wallet:", agent);
console.log("CELO balance:", formatEther(bal), "| raw tx count:", nonce, "| activated:", activated);
if (!activated && nonce !== 0) throw new Error("STOP: this wallet has sent raw transactions and can no longer be activated");

const client = createClient({
  chains: [CELO],
  appCode: ["even", TAG],
  agentIdentity: { name: "Even Agent", description: "Even agent wallet for the Celo Agents Open for Business hackathon." },
});
const admin = signerFromPrivateKey(env.ADMIN_PRIVATE_KEY);
const sessionSigner = signerFromPrivateKey(env.SESSION_PRIVATE_KEY);
const wallet = await client.createWallet({ signer: admin });
if (wallet.address.toLowerCase() !== agent.toLowerCase()) throw new Error("wallet address mismatch");

const permissions = {
  calls: [
    { to: REACTOR },
    { to: USDT, signature: "approve(address,uint256)" },
    { to: USDT, signature: "transfer(address,uint256)" },
    { to: CNGN, signature: "approve(address,uint256)" },
    { to: CNGN, signature: "transfer(address,uint256)" },
    { to: WBRL, signature: "approve(address,uint256)" },
    { to: WBRL, signature: "transfer(address,uint256)" },
    { to: WCOP, signature: "approve(address,uint256)" },
    { to: WCOP, signature: "transfer(address,uint256)" },
    { to: WARS, signature: "approve(address,uint256)" },
    { to: WARS, signature: "transfer(address,uint256)" },
    { to: IDRX, signature: "approve(address,uint256)" },
    { to: IDRX, signature: "transfer(address,uint256)" },
  ],
  spend: [
    { token: USDT, limit: 150000000n, period: "day" },
    { token: CNGN, limit: 250000000000n, period: "day" },
    { token: WBRL, limit: 900n * 10n ** 18n, period: "day" },
    { token: WCOP, limit: 550000n * 10n ** 18n, period: "day" },
    { token: WARS, limit: 275000n * 10n ** 18n, period: "day" },
    { token: IDRX, limit: 2900000n * 10n ** 2n, period: "day" },
  ],
};
const expiry = 1798761600; // 1 Jan 2027 00:00 UTC
const feeSpendLimit = parseEther("5");

console.log("\n--- PLAN ---");
console.log("Session may call: approve/transfer on USD-T, cNGN, wBRL, wCOP, wARS and IDRX, and the Textile reactor", REACTOR);
console.log("Caps per UTC day: 150 USD-T, 250000 cNGN, 900 wBRL, 550000 wCOP, 275000 wARS, 2900000 IDRX (each about $150-160), 5 CELO relay fees");
console.log("Expires:", new Date(expiry * 1000).toISOString());
console.log("Tag:", TAG);

const feeOpts = FEE === "none" ? {} : FEE === "usdt" ? { feeToken: USDT } : FEE === "list" ? { feeToken: [NATIVE_TOKEN, USDT] } : { feeToken: NATIVE_TOKEN };
console.log("Fee mode:", FEE);
let quote;
try {
  quote = await quoteGrantSession(wallet, admin, { permissions, expiry, sessionSigner, feeSpendLimit }, { networks: [CELO], ...feeOpts });
} catch (e) {
  console.log("QUOTE FAILED (fee mode " + FEE + "): code", e?.code, "|", String(e?.shortMessage || e?.message || e).slice(0, 160), "| cause:", String(e?.cause?.message || "").slice(0, 160));
  process.exit(1);
}
for (const line of quote.lines ?? []) console.log("cost: " + formatQuoteLine(line, CELO));
console.log("complete:", quote.complete);

if (!SEND) {
  console.log("\nDRY RUN: nothing was sent. To send, run: node grant-session.mjs --send");
  process.exit(0);
}
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question("\nType YES to send the Celo mainnet transaction: ");
rl.close();
if (answer.trim() !== "YES") { console.log("Cancelled. Nothing sent."); process.exit(0); }

const result = await client.grantSession({ wallet, signer: admin, permissions, expiry, sessionSigner, ...feeOpts, feeSpendLimit });
console.log("\nstatus:", result.status);
console.log("transactionHash:", result.transactionHash);
let legsText = "";
try { legsText = plain(result.legs); } catch { legsText = "(legs not printable)"; }
console.log("legs:", legsText);

let tag = null;
if (result.transactionHash) {
  try { tag = await verifyTx({ client: pub, hash: result.transactionHash }); } catch (e) { tag = { error: String(e) }; }
  console.log("attribution check:", plain(tag));
  console.log("explorer: https://celoscan.io/tx/" + result.transactionHash);
}
mkdirSync(".sessions", { recursive: true });
try { writeFileSync(".sessions/celo-session.backup-" + Date.now() + ".json", readFileSync(".sessions/celo-session.json", "utf8"), { mode: 0o600 }); console.log("old session file backed up"); } catch { console.log("no old session file to back up"); }
mkdirSync(".evidence", { recursive: true });
try { writeFileSync(".sessions/celo-session.json", plain({ network: "celo", wallet: agent, session: serializeSession(result) }) + "\n", { mode: 0o600 }); } catch (e) { console.log("could not save session file:", String(e)); }
writeFileSync(".evidence/celo-grant-" + Date.now() + ".json", plain({ wallet: agent, status: result.status, transactionHash: result.transactionHash, legs: legsText, tag, expiry, permissions }) + "\n");
console.log("CELO balance after:", formatEther(await pub.getBalance({ address: agent })));