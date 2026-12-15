var log = require('../lib/logger').child({ module: 'chimege' });

var URL = 'https://api.chimege.com/v1.2/transcribe';

async function transcribe(wav) {
  var res = await fetch(URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      Token: process.env.CHIMEGE_TOKEN,
    },
    body: wav,
  });

  var text = await res.text();

  if (!res.ok) {
    log.error({ status: res.status, code: res.headers.get('error-code'), body: text.slice(0, 200) }, 'Chimege алдаа');
    throw new Error('Chimege: ' + res.status);
  }

  log.debug({ bytes: wav.length, chars: text.length }, 'Дуу → текст');
  return text.trim();
}

module.exports = { transcribe };
