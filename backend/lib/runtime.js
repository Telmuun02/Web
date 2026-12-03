/**
 * Код хаана ажиллаж байгааг тодорхойлно
 *   Cloudflare Workers — сервер (production болон npm run dev / wrangler dev)
 *   Node.js            — зөвхөн скриптүүд (seed, user:create, db:check)
 *
 * isWorker - Cloudflare Workers дээр ажиллаж байвал true
 */

var isWorker = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

module.exports = { isWorker };
