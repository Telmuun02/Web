var positionNames = { chairman: 'СӨХ-ийн дарга', accountant: 'Нягтлан', technician: 'Засварчин', staff: 'Ажилтан' };

var methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' };

function money(n) {
  return Number(n || 0).toLocaleString('en-US') + '₮';
}

module.exports = { positionNames, methodNames, money };
