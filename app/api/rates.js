// Vercel serverless function: live rates from Textile FX (same as the local server's /api/rates).
const TEXTILE = "https://api.textilecredit.com/v2/rfq/preview";
const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const CORRIDORS = [
  { code: "NGN", symbol: "cNGN", name: "Nigerian naira", sign: "₦", token: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", dec: 6 },
  { code: "IDR", symbol: "IDRX", name: "Indonesian rupiah", sign: "Rp", token: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22", dec: 2 },
  { code: "ARS", symbol: "wARS", name: "Argentine peso", sign: "AR$", token: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D", dec: 18 },
  { code: "BRL", symbol: "wBRL", name: "Brazilian real", sign: "R$", token: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", dec: 18 },
];
async function preview(c) {
  const res = await fetch(TEXTILE, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId: 42220, sellToken: USDT, buyToken: c.token, sellAmount: "1000000" }), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json(); const d = j.data ?? j;
  const v = Number(d.buyAmount) / 10 ** c.dec;
  if (!(v > 0)) throw new Error("no price");
  return v;
}
module.exports = async (req, res) => {
  const out = await Promise.all(CORRIDORS.map(async (c) => {
    try { return { code: c.code, symbol: c.symbol, name: c.name, sign: c.sign, proven: c.code === "NGN", perUsd: await preview(c) }; } catch { return null; }
  }));
  const rates = out.filter(Boolean);
  res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
  if (!rates.length) return res.status(502).json({ error: "Textile rates unavailable" });
  res.status(200).json({ rates, source: "Textile FX preview, Celo mainnet", at: new Date().toISOString() });
};
