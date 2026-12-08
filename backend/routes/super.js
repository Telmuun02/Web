var express = require('express');
var dashboardController = require('../controllers/super/dashboardController');
var adminsController = require('../controllers/super/adminsController');
var auditController = require('../controllers/super/auditController');
var logsController = require('../controllers/super/logsController');

/**
 * Супер админы хуудастай холбоотой api ууд — /api/super/...
 * Зөвхөн level = 'super' ажилтан (routes/api.js: requireRole('admin', 'super'))
 */

var router = express.Router();

router.get('/dashboard', dashboardController.show);

router.get('/admins', adminsController.index);
router.patch('/admins/:id(\\d+)', adminsController.update);

router.get('/audit', auditController.index);

router.get('/logs', logsController.index);
router.delete('/logs', logsController.clear);

module.exports = router;
