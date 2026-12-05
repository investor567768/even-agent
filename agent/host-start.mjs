// Even Agent: start script for hosting (Railway or any server).
// settle.mjs reads .env and .sessions/celo-session.json from files. On a host those
// come from the host's secret settings instead, so this script writes them at start,
// keeps .state and .evidence on the persistent volume, then runs: node settle.mjs --auto
//
// Host settings needed (entered by the owner in the host dashboard, never committed):
//   ADMIN_PRIVATE_KEY, SESSION_PRIVATE_KEY   same values as agent/.env
//   SESSION_JSON_B64                          agent/.sessions/celo-session.json, base64
//   SEED_STATE_B64   (optional, first start)  agent/.state/settle.json, base64
//   DATA_DIR         (optional)               volume mount path, default /data
import { writeFileSync, mkdirSync, existsSync, symlinkSync } from "node:fs";
import { spawn } from "node:child_process";

// ADMIN_PRIVATE_KEY is only needed until TEXTILE_API_KEY is set; with the API key the owner key can leave the server.
const need = ["SESSION_PRIVATE_KEY", "SESSION_JSON_B64"];
if (!process.env.TEXTILE_API_KEY && !process.env.ADMIN_PRIVATE_KEY) need.push("TEXTILE_API_KEY (or ADMIN_PRIVATE_KEY)");
const missing = need.filter((k) => !process.env[k]);
if (missing.length) { console.error("Missing host settings:", missing.join(", ")); process.exit(1); }

const envLines = ["SESSION_PRIVATE_KEY=" + process.env.SESSION_PRIVATE_KEY.trim()];
if (process.env.TEXTILE_API_KEY) envLines.push("TEXTILE_API_KEY=" + process.env.TEXTILE_API_KEY.trim());
if (process.env.ADMIN_PRIVATE_KEY) envLines.push("ADMIN_PRIVATE_KEY=" + process.env.ADMIN_PRIVATE_KEY.trim());
writeFileSync(".env", envLines.join("\n") + "\n", { mode: 0o600 });
mkdirSync(".sessions", { recursive: true });
writeFileSync(".sessions/celo-session.json", Buffer.from(process.env.SESSION_JSON_B64.trim(), "base64").toString("utf8"), { mode: 0o600 });

const DATA = process.env.DATA_DIR || "/data";
if (existsSync(DATA)) {
  for (const d of ["state", "evidence"]) {
    mkdirSync(`${DATA}/${d}`, { recursive: true });
    if (!existsSync(`.${d}`)) symlinkSync(`${DATA}/${d}`, `.${d}`, "dir");
  }
  console.log("Saving .state and .evidence on the volume at", DATA);
} else {
  console.log("WARNING: no volume at", DATA, "- .state and .evidence will be lost on restart.");
}

if (process.env.SEED_STATE_B64 && !existsSync(".state/settle.json")) {
  mkdirSync(".state", { recursive: true });
  writeFileSync(".state/settle.json", Buffer.from(process.env.SEED_STATE_B64.trim(), "base64").toString("utf8"));
  console.log("Seeded .state/settle.json from SEED_STATE_B64.");
}

// live proof page (read-only). Errors here must never stop the settler, which runs as its own process.
process.on("uncaughtException", (e) => console.log("Proof page error (ignored):", e && e.message));
process.on("unhandledRejection", (e) => console.log("Proof page error (ignored):", e && e.message));
try { const m = await import("./proof-server.mjs"); m.startProofServer(); } catch (e) { console.log("Proof page not started:", e.message); }
const child = spawn(process.execPath, ["settle.mjs", "--auto"], { stdio: "inherit" });
let stopping = false;   // a normal stop (Railway swapping in a new version) exits cleanly, so it is not reported as a crash
child.on("exit", (code) => process.exit(stopping ? 0 : (code ?? 1)));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { stopping = true; child.kill(sig); });
