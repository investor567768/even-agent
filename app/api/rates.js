// Vercel serverless function: live rates from Textile FX (same as the local server's /api/rates).
const TEXTILE = "https://api.textilecredit.com/v2/rfq/preview";
const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const CORRIDORS = [
  { code: "NGN", symbol: "cNGN", name: "Nigerian naira", sign: "₦", token: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", dec: 6 },
  { code: "IDR", symbol: "IDRX", name: "Indonesian rupiah", sign: "Rp", token: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22", dec: 2 },
  { code: "ARS", symbol: "wARS", name: "Argentine peso", sign: "AR$", token: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D", dec: 18 },
  { code: "BRL", symbol: "wBRL", name: "Brazilian real", sign: "R$", token: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", dec: 18 },
  { code: "COP", symbol: "wCOP", name: "Colombian peso", sign: "COL$", token: "0x8a1D45e102e886510e891d2Ec656a708991e2D76", dec: 18 },
];
async function once(c) {
  const res = await fetch(TEXTILE, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId: 42220, sellToken: USDT, buyToken: c.token, sellAmount: "1000000" }), signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json(); const d = j.data ?? j;
  const v = Number(d.buyAmount) / 10 ** c.dec;
  if (!(v > 0)) throw new Error("no price");
  return v;
}
// Try up to 3 times: a single failed call must not drop a corridor (NGN went missing once).
async function preview(c) {
  let err;
  for (let i = 0; i < 2; i++) { try { return await once(c); } catch (x) { err = x; await new Promise((r) => setTimeout(r, 300)); } }
  throw err;
}
// A corridor can be open in one direction only. Selling the local token for USD₮ is a real swap, so quote that way
// (1,000,000 local units, so the fixed fee is small) and keep it apart from the normal rates. Never shown as dollars-to-local.
async function reverse(c) {
  const sell = (1000000n * 10n ** BigInt(c.dec)).toString();
  const res = await fetch(TEXTILE, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId: 42220, sellToken: c.token, buyToken: USDT, sellAmount: sell }), signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json(); const d = j.data ?? j;
  const usd = Number(d.buyAmount) / 1e6;
  if (!(usd > 0)) throw new Error("no price");
  return 1000000 / usd;
}
const last = {}; // last good price per corridor, kept while this function instance stays warm (up to 15 minutes)
module.exports = async (req, res) => {
  const out = await Promise.all(CORRIDORS.map(async (c) => {
    try { return { code: c.code, symbol: c.symbol, name: c.name, sign: c.sign, proven: c.code === "NGN", perUsd: await preview(c) }; } catch { return null; }
  }));
  // For corridors with no dollars-to-local quote, try local-to-dollars. Only used for selling local back to USD₮.
  const sellOnly = [];
  await Promise.all(CORRIDORS.map(async (c, i) => {
    if (out[i] || !(c.code === "COP")) return;
    try { sellOnly.push({ code: c.code, symbol: c.symbol, name: c.name, sign: c.sign, perUsd: await reverse(c) }); } catch {}
  }));
  const rates = [];
  CORRIDORS.forEach((c, i) => {
    if (out[i]) { last[c.code] = { r: out[i], t: Date.now() }; rates.push(out[i]); }
    else if (last[c.code] && Date.now() - last[c.code].t < 900000) rates.push({ ...last[c.code].r, stale: true });
  });
  // Never cache an answer that has no naira rate: the app needs it.
  if (rates.some((r) => r.code === "NGN")) res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
  else res.setHeader("Cache-Control", "no-store");
  if (!rates.length) return res.status(502).json({ error: "Textile rates unavailable" });
  if (!rates.some((r) => r.code === "NGN")) return res.status(502).json({ error: "Naira rate unavailable", rates });
  res.status(200).json({ rates, sellOnly, source: "Textile FX preview, Celo mainnet", at: new Date().toISOString() });
};
