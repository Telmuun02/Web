/**
 * Realtime симуляторын замууд - /api/sim (routes/api.js-д simKey-ээр хамгаалагдсан)
 * controllers/sim/simController.js
 */

var express = require('express');
var simController = require('../controllers/sim/simController');

var router = express.Router();

router.get('/state', simController.state);
router.post('/emit', simController.emit);
router.delete('/', simController.reset);
router.get('/polls', simController.polls);
router.post('/polls', simController.createPoll);
router.post('/polls/:id(\\d+)/vote', simController.votePoll);
router.post('/polls/:id(\\d+)/close', simController.closePoll);

module.exports = router;
