/**
 * Өгөгдлийн сангийн алдааг таних туслах: UNIQUE зөрчил буюу давхардсан утга мөн эсэх.
 */

function isDuplicate(err) {
  return /UNIQUE constraint failed/.test(String(err && err.message));
}

module.exports = { isDuplicate };
