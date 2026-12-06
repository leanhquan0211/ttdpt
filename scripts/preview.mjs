import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { desktop, mobile, output } from "./project.mjs";

const page = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phía sau nút LIVE · Final</title>
<style>body{margin:0;background:#0b202c;color:#fff4dc;font:16px system-ui}main{max-width:1200px;margin:auto;padding:16px}video{width:100%;aspect-ratio:16/9;background:#07151d;display:block}nav{display:flex;flex-wrap:wrap;gap:16px;margin:16px 0}a{color:#8ce4de}h1{font-size:22px}p{line-height:1.5}@media(orientation:landscape) and (max-height:550px){h1,p,nav{display:none}main{padding:0}video{height:100dvh}}</style>
<main><h1>Phía sau nút LIVE</h1><p>Bản mobile AAC · 1080p60. Xoay ngang hoặc mở toàn màn hình để xem rõ phụ đề.</p>
<video controls playsinline preload="metadata" poster="/poster.jpg" src="/mobile.mp4"></video>
<nav><a href="/mobile.mp4" download>Tải bản mobile</a><a href="/desktop.mp4" download>Tải bản desktop</a><a href="/delivery.json">Hồ sơ kiểm</a></nav></main><script>const v=document.querySelector('video');if(!v.canPlayType('audio/mp4; codecs="mp4a.40.2"')){v.src='/desktop.mp4';document.querySelector('p').textContent='Trình duyệt này không hỗ trợ AAC: đang phát bản desktop có tiếng MP3. Bản mobile AAC vẫn tải được qua liên kết bên dưới.';}</script></html>`;
const files = new Map([
  ["/desktop.mp4", desktop],
  ["/mobile.mp4", mobile],
  ["/poster.jpg", join(output, "poster.jpg")],
  ["/delivery.json", join(output, "delivery.json")],
]);
const server = createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405);
    res.end();
    return;
  }
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(req.method === "HEAD" ? "" : page);
    return;
  }
  const file = files.get(path);
  if (!file || !existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const size = statSync(file).size;
  const mime = path.endsWith(".mp4")
    ? "video/mp4"
    : path.endsWith(".jpg")
      ? "image/jpeg"
      : "application/json";
  const headers = {
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-cache",
  };
  let first = 0,
    last = size - 1,
    status = 200;
  if (req.headers.range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!m || (!m[1] && !m[2])) {
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      res.end();
      return;
    }
    if (m[1]) {
      first = Number(m[1]);
      last = m[2] ? Math.min(Number(m[2]), last) : last;
    } else first = Math.max(0, size - Number(m[2]));
    if (first > last || first >= size) {
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      res.end();
      return;
    }
    status = 206;
    headers["Content-Range"] = `bytes ${first}-${last}/${size}`;
  }
  headers["Content-Length"] = last - first + 1;
  res.writeHead(status, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = createReadStream(file, { start: first, end: last });
  stream.on("error", () => res.destroy());
  res.on("close", () => stream.destroy());
  stream.pipe(res);
});
server.listen(Number(process.env.PREVIEW_PORT || 8768), "127.0.0.1", () =>
  console.log(`Xem final: http://127.0.0.1:${server.address().port}`),
);
