function encodingExists(enc) {
  try {
    new TextDecoder(enc);
    return true;
  } catch (err) {
    return false;
  }
}

function decode(buf, enc) {
  return new TextDecoder(enc).decode(buf);
}

function getDecoder(enc) {
  var decoder = new TextDecoder(enc);
  return {
    write: function (buf) {
      return decoder.decode(buf, { stream: true });
    },
    end: function () {
      return decoder.decode();
    },
  };
}

function encode(str) {
  return Buffer.from(String(str), 'utf8');
}

module.exports = { encodingExists, decode, getDecoder, encode };
