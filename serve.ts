// Serve game/ on http://localhost:8080 for local play and screenshots.
// Static files only, no build step: node serve.ts, then open the URL.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (req, res) => {
  try {
    const raw = (req.url ?? "/").split("?")[0];
    const path = raw === "/" ? "/index.html" : decodeURIComponent(raw);
    if (path.includes("..")) {
      res.writeHead(400);
      res.end("bad path");
      return;
    }
    const file = await readFile(join(here, "game", path));
    res.writeHead(200, {
      "content-type": MIME[extname(path)] ?? "application/octet-stream",
    });
    res.end(file);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

server.listen(8080, () => {
  console.log("HOT LETTER at http://localhost:8080");
});
