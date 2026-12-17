/**
 * Түлхүүр-утгын сан — Cloudflare дээр KV (wrangler.jsonc → kv_namespaces → "SETTINGS"), компьютер дээр backend/.data/kv.json.
 * worker.js эхлэхдээ kv.use(env.SETTINGS) гэж KV-г өгнө; өгөөгүй бол local файл (storage.js-тэй адил санаа).
 * KV — олон уншдаг, ховор өөрчлөгддөг, хэдэн секунд хоцорч болох зүйлд (тохиргоо). Төлбөр, хүсэлт шиг үнэн өгөгдөл D1-д.
 *
 * use(binding) - KV binding тохируулна (зөвхөн worker.js)
 * get(key) - JSON утга эсвэл null
 * put(key, value) - JSON болгож хадгална
 */

var fs = require('fs/promises');
var path = require('path');

var namespace = null;
function file() {
  return path.join(__dirname, '..', '.data', 'kv.json');
}

async function readAll() {
  try {
    return JSON.parse(await fs.readFile(file(), 'utf8'));
  } catch (err) {
    return {};
  }
}

function use(binding) {
  namespace = binding || null;
}

async function get(key) {
  // cacheTtl: тухайн байршилд 60 сек санана — уншилт хурдан, өөрчлөлт 1 минут хүртэл хоцорч болно
  if (namespace) return namespace.get(key, { type: 'json', cacheTtl: 60 });
  var all = await readAll();
  return key in all ? all[key] : null;
}

async function put(key, value) {
  if (namespace) return namespace.put(key, JSON.stringify(value));
  var all = await readAll();
  all[key] = value;
  await fs.mkdir(path.dirname(file()), { recursive: true });
  await fs.writeFile(file(), JSON.stringify(all, null, 2));
}

module.exports = { use, get, put };
