const http = require("http"), fs = require("fs"), path = require("path");
const root = "F:/project etg/3";
const mimes = { ".html": "text/html", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/contact_sheet.html";
  if (p.startsWith("/images/")) p = "/public" + p;
  const f = path.join(root, p);
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); res.end("nf"); return; }
    res.writeHead(200, { "Content-Type": mimes[path.extname(f).toLowerCase()] || "application/octet-stream" });
    res.end(d);
  });
}).listen(5174, () => console.log("serving on 5174"));