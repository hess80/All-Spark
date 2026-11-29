import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const allowed = new Set(['/index.html', '/src/main.js', '/src/model.js', '/src/data.js', '/src/data-extra.js', '/src/styles.css']);

http.createServer(async (req, res) => {
  let path = normalize(new URL(req.url, 'http://x').pathname);
  if (path === '/') path = '/index.html';
  if (!allowed.has(path)) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': types[extname(path)] }).end(body);
  } catch {
    res.writeHead(500).end('Error');
  }
}).listen(port, () => console.log(`All Spark Workbench running at http://localhost:${port}`));
