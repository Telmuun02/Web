/**
 * Файлын сан — R2 (wrangler.jsonc → r2_buckets → "FILES"). Компьютер дээр wrangler dev локал R2-ыг дуурайна.
 * worker.js эхлэхдээ storage.use(env.FILES) гэж өгнө.
 * key — файлын нэр, хавтастай байж болно: 'meetings/42.webm'
 *
 * use(bucket) - R2 binding тохируулна (зөвхөн worker.js)
 * put(key, data, type) - файл хадгална (data: Buffer, ArrayBuffer эсвэл stream)
 * get(key, range) - { body, type, size } эсвэл null; range — { offset, length } (видео гүйлгэхэд хэсгийг нь)
 * size(key) - файлын хэмжээ (байт), байхгүй бол null
 * remove(key) - файл устгана
 * begin(key, type) - хэсэгчлэн илгээх файл эхлүүлнэ → uploadId
 * part(key, uploadId, n, data) - n дэх хэсэг, дурын дарааллаар (сүүлчийнхээс бусад нь ≥ 5MB) → { partNumber, etag }
 * finish(key, uploadId, parts) - хэсгүүдийг дугаарын дарааллаар нэг файл болгоно
 */

var bucket = null;

function use(binding) {
  bucket = binding;
}

async function put(key, data, type) {
  return bucket.put(key, data, { httpMetadata: { contentType: type } });
}

async function get(key, range) {
  var obj = await bucket.get(key, range ? { range: range } : undefined);
  return obj && { body: obj.body, type: obj.httpMetadata.contentType, size: obj.size };
}

async function size(key) {
  var obj = await bucket.head(key);
  return obj ? obj.size : null;
}

async function remove(key) {
  return bucket.delete(key);
}

async function begin(key, type) {
  return (await bucket.createMultipartUpload(key, { httpMetadata: { contentType: type } })).uploadId;
}

async function part(key, uploadId, n, data) {
  return bucket.resumeMultipartUpload(key, uploadId).uploadPart(n, data);
}

async function finish(key, uploadId, parts) {
  var sorted = parts.slice().sort(function (a, b) { return a.partNumber - b.partNumber; });
  return bucket.resumeMultipartUpload(key, uploadId).complete(sorted);
}

module.exports = { use, put, get, size, remove, begin, part, finish };
