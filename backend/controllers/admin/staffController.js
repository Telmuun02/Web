var { Admins } = require('../../db/models');

async function index(req, res) {
  var staff = await Admins.list();
  res.json(staff.map(function (u) {
    return { id: u.id, name: u.name, phone: u.phone, email: u.email, position: u.position };
  }));
}

module.exports = { index };
