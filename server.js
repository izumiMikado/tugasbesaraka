// Server lokal tanpa dependensi: menyajikan folder public/ dan API data saham dari folder data/
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

// Cache hasil parsing CSV, diperbarui otomatis bila berkas berubah
const cache = new Map();
function readCsv(file) {
  const mtime = fs.statSync(file).mtimeMs;
  const hit = cache.get(file);
  if (hit && hit.mtime === mtime) return hit.data;
  const lines = fs.readFileSync(file, "utf8").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  let ci = head.indexOf("Adj Close");
  if (ci < 0) ci = head.indexOf("Close");
  let data = null;
  if (ci >= 0) {
    const d = [], px = [];
    for (let i = 1; i < lines.length; i++) {
      const q = lines[i].split(",");
      const v = parseFloat(q[ci]);
      if (v > 0 && q[0]) { d.push(q[0]); px.push(v); }
    }
    data = { d, px };
  }
  cache.set(file, { mtime, data });
  return data;
}

// Menghitung harga terakhir dan return tahunan tiap saham pada jendela Y tahun terakhir
function loadStocks(years) {
  const stocks = [], skipped = [];
  if (!fs.existsSync(DATA_DIR)) return { stocks, skipped };
  const files = fs.readdirSync(DATA_DIR).filter((f) => /\.csv$/i.test(f)).sort();
  for (const f of files) {
    const t = f.replace(/\.csv$/i, "").toUpperCase();
    let o = null;
    try { o = readCsv(path.join(DATA_DIR, f)); } catch (_) {}
    if (!o || o.px.length < 30) { skipped.push(t); continue; }
    const c = new Date(o.d[o.d.length - 1]);
    c.setFullYear(c.getFullYear() - years);
    const cut = c.toISOString().slice(0, 10);
    const lim = new Date(c.getTime() + 10 * 864e5).toISOString().slice(0, 10);
    if (o.d[0] > lim) { skipped.push(t); continue; }
    const px = o.px.filter((_, i) => o.d[i] > cut);
    if (px.length < 30) { skipped.push(t); continue; }
    let s = 0;
    for (let i = 1; i < px.length; i++) s += px[i] / px[i - 1] - 1;
    const r = Math.max(-0.5, Math.min(1.5, (s / (px.length - 1)) * 252));
    stocks.push({ t, p: px[px.length - 1], r, rows: px.length });
  }
  return { stocks, skipped };
}

function send(res, code, type, body) {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://localhost");
  if (req.method !== "GET") return send(res, 405, "text/plain", "Method Not Allowed");

  if (u.pathname === "/api/stocks") {
    const years = Math.min(30, Math.max(1, parseInt(u.searchParams.get("years")) || 5));
    return send(res, 200, MIME[".json"], JSON.stringify({ years, ...loadStocks(years) }));
  }

  let rel = decodeURIComponent(u.pathname);
  if (rel === "/") rel = "/index.html";
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, "text/plain", "Forbidden");
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, "text/plain", "Not Found");
    send(res, 200, MIME[path.extname(file)] || "application/octet-stream", buf);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Aplikasi berjalan di http://localhost:${PORT}`);
  console.log(`Data CSV dibaca dari: ${DATA_DIR}`);
});
