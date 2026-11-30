/**
 * Файлын сан — Cloudflare дээр R2 (wrangler.jsonc → r2_buckets → "FILES"), компьютер дээр backend/.data/files/ хавтас.
 * worker.js эхлэхдээ storage.use(env.FILES) гэж R2-ыг өгнө; өгөөгүй бол local хавтас.
 * Worker-т __dirname байхгүй тул local замыг зөвхөн хэрэгтэй үед local(key)-ээр тооцно (модуль ачаалахад биш).
 *
 * local(key) - (дотоод) компьютер дээрх файлын зам
 * key — файлын нэр, хавтастай байж болно: 'meetings/42.webm'
 *
 * use(bucket) - R2 binding тохируулна (зөвхөн worker.js)
 * put(key, data, type) - файл хадгална (data: Buffer, ArrayBuffer эсвэл stream)
 * get(key, range) - { body, type, size } эсвэл null; range — { offset, length } (видео гүйлгэхэд хэсгийг нь)
 * remove(key) - файл устгана
 * begin(key, type) - хэсэгчлэн илгээх файл эхлүүлнэ → uploadId
 * part(key, uploadId, n, data) - n дэх хэсэг, дурын дарааллаар (R2: сүүлчийнхээс бусад нь ≥ 5MB) → { partNumber, etag }
 * finish(key, uploadId, parts) - хэсгүүдийг дугаарын дарааллаар нэг файл болгоно (local: key.partN файлуудыг нийлүүлээд устгана)
 */

var fs = require('fs/promises');
var path = require('path');

var bucket = null;
function local(key) {
  return path.join(__dirname, '..', '.data', 'files', key);
}

function use(binding) {
  bucket = binding;
}

async function put(key, data, type) {
  if (bucket) return bucket.put(key, data, { httpMetadata: { contentType: type } });
  var file = local(key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, Buffer.from(data));
}

async function get(key, range) {
  if (bucket) {
    var obj = await bucket.get(key, range ? { range: range } : undefined);
    return obj && { body: obj.body, type: obj.httpMetadata.contentType, size: obj.size };
  }
  try {
    var buf = await fs.readFile(local(key));
    if (range) buf = buf.subarray(range.offset, range.offset + range.length);
    return { body: buf, type: null, size: buf.length };
  } catch (err) {
    return null;
  }
}

async function remove(key) {
  if (bucket) return bucket.delete(key);
  await fs.rm(local(key), { force: true });
}

async function begin(key, type) {
  if (bucket) return (await bucket.createMultipartUpload(key, { httpMetadata: { contentType: type } })).uploadId;
  await fs.mkdir(path.dirname(local(key)), { recursive: true });
  return 'local';
}

async function part(key, uploadId, n, data) {
  if (bucket) return bucket.resumeMultipartUpload(key, uploadId).uploadPart(n, data);
  await fs.writeFile(local(key) + '.part' + n, Buffer.from(data));
  return { partNumber: n, etag: 'local' };
}

async function finish(key, uploadId, parts) {
  var sorted = parts.slice().sort(function (a, b) { return a.partNumber - b.partNumber; });
  if (bucket) return bucket.resumeMultipartUpload(key, uploadId).complete(sorted);
  var file = local(key);
  await fs.writeFile(file, '');
  for (var p of sorted) {
    await fs.appendFile(file, await fs.readFile(file + '.part' + p.partNumber));
    await fs.rm(file + '.part' + p.partNumber);
  }
}

module.exports = { use, put, get, remove, begin, part, finish };
