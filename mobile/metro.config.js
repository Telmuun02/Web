const http = require('http')
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
const three = path.join(__dirname, 'node_modules/three/build/three.module.js')

config.resolver.resolveRequest = (context, name, platform) =>
  name === 'three' ? { type: 'sourceFile', filePath: three } : context.resolveRequest(context, name, platform)

function toBackend(req, res) {
  const proxy = http.request({ host: '127.0.0.1', port: 3000, path: req.url, method: req.method, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode, r.headers)
    r.pipe(res)
  })
  proxy.on('error', () => res.writeHead(502).end())
  req.pipe(proxy)
}

function socketToBackend(req, socket, head) {
  const proxy = http.request({ host: '127.0.0.1', port: 3000, path: req.url, headers: req.headers })
  proxy.on('upgrade', (r, backend, first) => {
    const headers = Object.entries(r.headers).map(([k, v]) => `${k}: ${v}\r\n`).join('')
    socket.write(`HTTP/1.1 101 Switching Protocols\r\n${headers}\r\n`)
    socket.write(first)
    backend.write(head)
    backend.on('error', () => socket.destroy())
    socket.on('error', () => backend.destroy())
    backend.pipe(socket).pipe(backend)
  })
  proxy.on('response', () => socket.destroy())
  proxy.on('error', () => socket.destroy())
  proxy.end()
}

const ready = new WeakSet()

function proxySockets(server) {
  if (ready.has(server)) return
  ready.add(server)
  const metro = server.listeners('upgrade')
  server.removeAllListeners('upgrade')
  server.on('upgrade', (req, socket, head) =>
    req.url.startsWith('/api/') ? socketToBackend(req, socket, head) : metro.forEach((fn) => fn(req, socket, head)))
}

config.server.enhanceMiddleware = (metro) => (req, res, next) => {
  proxySockets(req.socket.server)
  return req.url.startsWith('/api/') ? toBackend(req, res) : metro(req, res, next)
}

module.exports = config
