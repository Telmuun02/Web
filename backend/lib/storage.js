var bucket = null;

function use(binding) {
  bucket = binding;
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

module.exports = { use, begin, part, finish };
