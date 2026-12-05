const http = require('http')
const fs = require('fs')
const path = require('path')
const dir = __dirname // docs/mockups
http.createServer((req, res) => {
  const name = path.basename(decodeURIComponent(req.url.split('?')[0])) || 'koolanga-educator-home-full.html'
  const file = path.join(dir, name)
  if (!file.endsWith('.html') || !fs.existsSync(file)) { res.writeHead(404); return res.end('Not found') }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  fs.createReadStream(file).pipe(res)
}).listen(4317, '127.0.0.1')
