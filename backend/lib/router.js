var express = require('express');

var METHODS = ['get', 'post', 'put', 'patch', 'delete', 'all'];

function wrap(fn) {
  return function (req, res, next) {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function Router() {
  var router = express.Router();
  METHODS.forEach(function (method) {
    var original = router[method].bind(router);
    router[method] = function (path) {
      var handlers = Array.prototype.slice.call(arguments, 1).map(wrap);
      return original.apply(null, [path].concat(handlers));
    };
  });
  return router;
}

module.exports = Router;
