/**
 * Супер админ: үйлдлийн бүртгэл - /api/super/audit
 * Хуудас: super Audit (/super/audit)
 * Зөвхөн өөрт харьяалагдах (admins.super_id) ажилтнуудын үйлдэл
 *
 * index - сүүлийн 100 үйлдэл, шинээс нь. admin өгвөл зөвхөн тэр ажилтных (өөрийн ажилтан биш бол хоосон)
 *   GET /api/super/audit?admin=:id
 *   Үйлдэл = бүртгэсэн төлбөр, нийтэлсэн зарлал, үүсгэсэн санал хураалт (Admins.recentActions)
 */

var { Admins } = require('../../db/models');
var { describe } = require('../admin/activityController');

async function index(req, res, next) {
  try {
    var ids = (await Admins.team(req.user.id)).map(function (a) { return a.id; });
    var wanted = Number(req.query.admin);
    var scope = wanted ? ids.filter(function (id) { return id === wanted; }) : ids;

    var rows = await Admins.recentActions(100, scope);
    res.json(rows.map(function (r) { return { ...describe(r), type: r.type }; }));
  } catch (err) {
    next(err);
  }
}

module.exports = { index };
