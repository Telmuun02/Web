/**
 * Зарлага - /api/admin/expenses
 * Хуудас: admin Reports (/admin/reports) — "Зарлагын жагсаалт" карт. Нийтэлсэн сарынх оршин суугчийн шилэн дансанд харагдана
 *
 * index - сарын зарлага бүр, огноогоор
 *   GET /api/admin/expenses?period=YYYY-MM-01
 * store - зарлага нэмнэ, сар нь огнооноос (СӨХ-ийн дарга, нягтлан)
 *   POST /api/admin/expenses { category, title, amount, spent_at: 'YYYY-MM-DD' }
 * destroy - зарлага устгана (СӨХ-ийн дарга, нягтлан)
 *   DELETE /api/admin/expenses/:id
 *
 * canEdit(req) - (дотоод) СӨХ-ийн дарга эсвэл нягтлан эсэх
 */

var { Expenses, Admins } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'admin/expenses' });

async function canEdit(req) {
  var admin = await Admins.find(req.user.id);
  return Boolean(admin && ['chairman', 'accountant'].includes(admin.position));
}

async function index(req, res, next) {
  try {
    if (!/^\d{4}-\d{2}-01$/.test(req.query.period || '')) return res.status(400).json({ error: 'Сар буруу байна' });
    res.json(await Expenses.forPeriod(req.query.period));
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    if (!(await canEdit(req))) return res.status(403).json({ error: 'Зарлагыг СӨХ-ийн дарга эсвэл нягтлан бүртгэнэ' });

    var category = String(req.body.category || '');
    var title = String(req.body.title || '').trim();
    var amount = Number(req.body.amount);
    var spentAt = String(req.body.spent_at || '');

    if (!Expenses.categories.includes(category)) return res.status(400).json({ error: 'Ангилал буруу байна' });
    if (!title || title.length > 120) return res.status(400).json({ error: 'Зарлагын нэрээ оруулна уу' });
    if (!Number.isInteger(amount) || amount <= 0) return res.status(400).json({ error: 'Дүн буруу байна' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(spentAt) || isNaN(new Date(spentAt))) return res.status(400).json({ error: 'Огноо буруу байна' });

    var expense = await Expenses.create({
      period: spentAt.slice(0, 8) + '01',
      category: category,
      title: title,
      amount: amount,
      spent_at: spentAt,
      recorded_by: req.user.id,
    });
    log.info({ by: req.user.id, id: expense.id, category: category, amount: amount }, 'Зарлага бүртгэлээ');
    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
}

async function destroy(req, res, next) {
  try {
    if (!(await canEdit(req))) return res.status(403).json({ error: 'Зарлагыг СӨХ-ийн дарга эсвэл нягтлан устгана' });
    var removed = await Expenses.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Зарлага олдсонгүй' });
    log.info({ by: req.user.id, id: Number(req.params.id) }, 'Зарлага устгалаа');
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { index, store, destroy };
