// Even app server: serves the landing page and the app, fetches live rates from Textile FX,
// and reads onchain proof from agent/.evidence. No packages needed.
// Run from the repo folder:  node app/server.mjs
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = join(here, "..", "agent", ".evidence");
const PORT = Number(process.env.PORT || 3000);
const TEXTILE = "https://api.textilecredit.com/v2/rfq/preview";
const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const CORRIDORS = [
  { code: "NGN", symbol: "cNGN", name: "Nigerian naira", sign: "₦", token: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", dec: 6 },
  { code: "IDR", symbol: "IDRX", name: "Indonesian rupiah", sign: "Rp", token: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22", dec: 2 },
  { code: "ARS", symbol: "wARS", name: "Argentine peso", sign: "AR$", token: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D", dec: 18 },
  { code: "BRL", symbol: "wBRL", name: "Brazilian real", sign: "R$", token: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", dec: 18 },
  { code: "COP", symbol: "wCOP", name: "Colombian peso", sign: "COL$", token: "0x8a1D45e102e886510e891d2Ec656a708991e2D76", dec: 18 },
];

let cache = { at: 0, value: null };
async function preview(c) {
  const res = await fetch(TEXTILE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId: 42220, sellToken: USDT, buyToken: c.token, sellAmount: "1000000" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json();
  const d = j.data ?? j;
  const v = Number(d.buyAmount) / 10 ** c.dec;
  if (!(v > 0)) throw new Error("no price");
  return v;
}
async function rates() {
  if (cache.value && Date.now() - cache.at < 30000) return cache.value;
  const out = await Promise.all(CORRIDORS.map(async (c) => {
    try { return { code: c.code, symbol: c.symbol, name: c.name, sign: c.sign, proven: c.code === "NGN", perUsd: await preview(c) }; }
    catch { return null; }
  }));
  const value = { rates: out.filter(Boolean), source: "Textile FX preview, Celo mainnet", at: new Date().toISOString() };
  if (!value.rates.length) throw new Error("Textile rates unavailable");
  cache = { at: Date.now(), value };
  return value;
}

// Read proof straight from the evidence files the agent scripts saved (never typed by hand).
async function proof() {
  let files = [];
  try { files = (await readdir(EVIDENCE)).filter((f) => f.endsWith(".json")).sort(); } catch {}
  // No private evidence folder (for example a fresh clone): use the published, checked list.
  if (!files.length) { try { return JSON.parse(await readFile(join(here, "proof.json"), "utf8")).proof || []; } catch { return []; } }
  const kinds = [
    ["celo-textile-swap-", "Tagged Textile FX conversion: USD₮ to cNGN, sent by the agent under its session key"],
    ["celo-tagged-test-", "Tagged payment sent by the agent under its session key"],
    ["celo-grant-", "Session key granted to the agent wallet (Altana)"],
  ];
  const found = [];
  for (const [prefix, label] of kinds) {
    const mine = files.filter((f) => f.startsWith(prefix));
    if (!mine.length) continue;
    try {
      const j = JSON.parse(await readFile(join(EVIDENCE, mine[mine.length - 1]), "utf8"));
      const hash = [j.transactionHash, j.txHash, j.hash, j.grantTx, j.transaction].find((h) => typeof h === "string" && /^0x[0-9a-fA-F]{64}$/.test(h));
      if (hash) found.push({ label, hash, codes: j.tag && Array.isArray(j.tag.codes) ? j.tag.codes : null });
    } catch {}
  }
  return found;
}

const pages = { "/": "landing.html", "/app": "app.html" };
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  try {
    if (path === "/api/rates") return json(res, 200, await rates());
    if (path === "/api/rate") {
      const r = (await rates()).rates.find((x) => x.code === "NGN");
      if (!r) throw new Error("naira rate unavailable");
      return json(res, 200, { ngnPerUsd: r.perUsd, at: new Date().toISOString() });
    }
    if (path === "/api/proof") return json(res, 200, { proof: await proof() });
    if (path === "/tag.json") {
      let body; try { body = await readFile(join(here, "tag.json")); } catch { return json(res, 404, { error: "tag.json missing: run node make-tag.mjs in the agent folder" }); }
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); return res.end(body);
    }
    if (pages[path]) {
      const body = await readFile(join(here, pages[path]));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(body);
    }
    res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found");
  } catch (e) { json(res, 502, { error: e instanceof Error ? e.message : String(e) }); }
}).listen(PORT, () => console.log("Even is running: open http://localhost:" + PORT));

function json(res, code, v) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(v));
}
