import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3007;
const API_PORT = Number(process.env.API_PORT) || 4000;
const DIST = path.join(__dirname, 'dist');

const mimes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

const server = http.createServer((req, res) => {
  const reqUrl = req.url || '/';
  const reqPath = decodeURIComponent(reqUrl.split('?')[0]);

  // 1. Proxy API requests (/api/*) to backend Express server on port 4000
  if (reqPath.startsWith('/api')) {
    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: API_PORT,
        path: req.url,
        method: req.method,
        headers: {
          ...req.headers,
          host: `127.0.0.1:${API_PORT}`,
        },
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
      }
    );

    proxyReq.on('error', (err) => {
      console.error('API Proxy error:', err.message);
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Gagal terhubung ke server API backend (Port 4000).' }));
    });

    req.pipe(proxyReq, { end: true });
    return;
  }

  // 2. Serve static files from dist/ (Hardened against Path Traversal)
  const normalizedDist = path.resolve(DIST);
  // Root-bind reqPath so any /../../../ collapses at root '/'
  const sanitizedRelPath = path.join('/', reqPath === '/' ? '/index.html' : reqPath).replace(/^[/\\]+/, '');
  const resolvedPath = path.resolve(normalizedDist, sanitizedRelPath);

  // Security check: ensure target path is strictly within DIST directory
  if (!resolvedPath.startsWith(normalizedDist)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Access Denied: Path Traversal Detected');
    return;
  }

  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };

  if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
    const ext = path.extname(resolvedPath).toLowerCase();
    const headers = {
      ...securityHeaders,
      'Content-Type': mimes[ext] || 'application/octet-stream',
    };
    // index.html references the current build's hashed JS/CSS filenames — it must never be
    // served stale, or the browser keeps running an old bundle after every rebuild+restart.
    // The hashed asset files themselves are safe to cache (a new build gets new filenames).
    if (ext === '.html') headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
    res.writeHead(200, headers);
    fs.createReadStream(resolvedPath).pipe(res);
    return;
  }

  // 3. Fallback to index.html for SPA client-side routing (React Router)
  const indexPath = path.join(normalizedDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.writeHead(200, {
      ...securityHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    });
    fs.createReadStream(indexPath).pipe(res);
  } else {
    res.writeHead(404, { ...securityHeaders, 'Content-Type': 'text/plain' });
    res.end('Folder build (dist) tidak ditemukan. Silakan jalankan `npm run build` terlebih dahulu.');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`E-Warga Web running on http://0.0.0.0:${PORT} (Proxying /api to 127.0.0.1:${API_PORT})`);
});
