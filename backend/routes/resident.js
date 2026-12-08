var express = require('express');
var homeController = require('../controllers/user/homeController');
var payController = require('../controllers/user/payController');
var requestsController = require('../controllers/user/requestsController');
var newsController = require('../controllers/user/newsController');
var profileController = require('../controllers/user/profileController');
var chatController = require('../controllers/user/chatController');
var voiceController = require('../controllers/user/voiceController');
var meetingController = require('../controllers/user/meetingController');
var roomController = require('../controllers/user/roomController');
var notificationsController = require('../controllers/user/notificationsController');
var transparencyController = require('../controllers/user/transparencyController');
var recordingsController = require('../controllers/admin/recordingsController');
var camerasController = require('../controllers/user/camerasController');

/**
 * resident хуудастай холбоотой api ууд ба доор байдлаар харагдана.
 */

var router = express.Router();

router.get('/home', homeController.show);

router.get('/notifications', notificationsController.index);
router.post('/notifications/seen', notificationsController.seen);

router.get('/transparency', transparencyController.show);

router.get('/pay', payController.show);
router.post('/pay', payController.pay);

router.get('/requests', requestsController.index);
router.post('/requests', requestsController.store);

router.get('/news', newsController.index);
router.post('/polls/:id(\\d+)/vote', newsController.vote);

router.get('/meeting', meetingController.show);

router.get('/recordings', recordingsController.index);
router.get('/recordings/:id(\\d+)', recordingsController.show);
router.get('/recordings/:id(\\d+)/file', recordingsController.file);

router.get('/cameras', camerasController.index);
router.get('/cameras/:id/video', camerasController.video);

router.get('/room', roomController.show);
router.get('/room/album', roomController.album);
router.post('/room/items', roomController.buy);
router.patch('/room/items/:id(\\d+)', roomController.update);
router.delete('/room/items/:id(\\d+)', roomController.sell);

router.get('/profile', profileController.show);

router.post('/chat', chatController.send);

router.post('/transcribe', voiceController.transcribe);


module.exports = router;
