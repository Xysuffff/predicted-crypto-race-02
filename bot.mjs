import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Load .env
const envPath = resolve(process.cwd(), ".env");
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
}

const API_KEY = process.env.CT_API_KEY;
const BASE_URL = process.env.PREDICTED_BASE_URL || "https://predicted.gg";
const COMMIT8 = "86bb5a5f";
const DRY_RUN = process.argv.includes("--dry-run");
const INTERVAL_MS = 60_000;
const ORDER_USD = 250; // sizing kecil-menengah agar drawdown terkontrol (MPPM gamma=10)

// Map simbol predicted.gg -> pair Kraken public ticker
const PAIRS = [
  { symbol: "BTC-USD", kraken: "XXBTZUSD", minQty: 0.0001 },
  { symbol: "ETH-USD", kraken: "XETHZUSD", minQty: 0.005 },
  { symbol: "SOL-USD", kraken: "SOLUSD",   minQty: 0.05 },
];

if (!API_KEY) {
  console.error("CT_API_KEY tidak ditemukan di .env");
  process.exit(1);
}

let seq = Date.now() % 100000;
const priceHist = new Map(PAIRS.map((p) => [p.symbol, []]));

async function api(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(json)}`);
  return json;
}

async function getPrices() {
  const url = "https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD,SOLUSD";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kraken HTTP ${res.status}`);
  const json = await res.json();
  if (json.error?.length) throw new Error(`Kraken: ${json.error.join(", ")}`);
  const out = {};
  for (const p of PAIRS) {
    const k = json.result?.[p.kraken];
    const last = Number(k?.c?.[0]);
    if (Number.isFinite(last) && last > 0) out[p.symbol] = last;
  }
  return out;
}

async function getPositionsMap() {
  const r = await api("/v1/positions");
  const list = Array.isArray(r) ? r : (r.items ?? r.positions ?? []);
  const map = new Map();
  for (const pos of list) {
    if (pos.symbol && pos.qty !== undefined) map.set(pos.symbol, String(pos.qty));
  }
  return map;
}

async function placeOrder(symbol, side, qty) {
  const tag = `mf1.${COMMIT8}.${++seq}`;
  const body = {
    symbol,
    side,
    asset_class: "crypto",
    type: "market",
    time_in_force: "gtc",
    qty: String(qty),
    client_order_id: tag,
  };
  if (DRY_RUN) {
    console.log(`[DRY-RUN] ${side.toUpperCase()} ${qty} ${symbol} tag=${tag}`);
    return;
  }
  const r = await api("/v1/orders", { method: "POST", body: JSON.stringify(body) });
  console.log(`[ORDER] ${side.toUpperCase()} ${qty} ${symbol} tag=${tag} ->`, r.status ?? r.id ?? "ok");
}

async function tick() {
  let prices, posMap;
  try {
    prices = await getPrices();
    posMap = await getPositionsMap();
  } catch (e) {
    console.error("[ERR] fetch:", e.message);
    return;
  }

  for (const { symbol, minQty } of PAIRS) {
    try {
      const p = prices[symbol];
      if (!p) continue;
      const hist = priceHist.get(symbol);
      hist.push(p);
      if (hist.length > 20) hist.shift();

      if (hist.length < 5) {
        console.log(`[WARMUP] ${symbol} ${p} (${hist.length}/5)`);
        continue;
      }

      const avg = hist.reduce((a, b) => a + b, 0) / hist.length;
      const dev = (p - avg) / avg;
      const heldQty = posMap.get(symbol);
      console.log(`[TICK] ${symbol} price=${p.toFixed(2)} avg=${avg.toFixed(2)} dev=${(dev * 100).toFixed(3)}% held=${heldQty ?? "0"}`);

      // Buy ringan saat dev <= -0.2%, sell semua posisi persis sesuai qty API saat dev >= +0.2%
      if (dev <= -0.001 && !heldQty) {
        const qty = Math.max(minQty, ORDER_USD / p).toFixed(6);
        await placeOrder(symbol, "buy", qty);
      } else if (dev >= 0.001 && heldQty && Number(heldQty) > 0) {
        await placeOrder(symbol, "sell", heldQty);
      }
    } catch (e) {
      console.error(`[ERR] ${symbol}:`, e.message);
    }
  }
}

console.log(`Mulai bot crypto (${DRY_RUN ? "DRY-RUN" : "LIVE"}) commit=${COMMIT8}`);
await tick();
setInterval(tick, INTERVAL_MS);
