var isWorker = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

module.exports = { isWorker };
