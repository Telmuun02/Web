var simController = require('../controllers/sim/simController');

var router = require('../lib/router')();

router.get('/state', simController.state);
router.post('/emit', simController.emit);
router.delete('/', simController.reset);
router.get('/polls', simController.polls);
router.post('/polls', simController.createPoll);
router.post('/polls/:id(\\d+)/vote', simController.votePoll);
router.post('/polls/:id(\\d+)/close', simController.closePoll);

module.exports = router;
