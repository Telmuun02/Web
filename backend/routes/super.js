var dashboardController = require('../controllers/super/dashboardController');
var adminsController = require('../controllers/super/adminsController');
var auditController = require('../controllers/super/auditController');
var logsController = require('../controllers/super/logsController');

var router = require('../lib/router')();

router.get('/dashboard', dashboardController.show);

router.get('/admins', adminsController.index);
router.patch('/admins/:id(\\d+)', adminsController.update);

router.get('/audit', auditController.index);

router.get('/logs', logsController.index);
router.delete('/logs', logsController.clear);

module.exports = router;
