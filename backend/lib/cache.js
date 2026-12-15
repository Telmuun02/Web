async function cached(req, res, ttl, load) {
  var key = new Request('https://cache' + req.originalUrl);
  var hit = await caches.default.match(key);
  if (hit) return res.json(await hit.json());
  var data = await load();
  await caches.default.put(key, new Response(JSON.stringify(data), { headers: { 'Cache-Control': 'max-age=' + ttl } }));
  res.json(data);
}

function forget(path) {
  return caches.default.delete(new Request('https://cache/api' + path));
}

module.exports = { cached, forget };
