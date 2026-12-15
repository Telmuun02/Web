var { Polls } = require('../../db/models');
var actions = require('../../services/actions');

async function index(req, res) {
  res.json(await Polls.list());
}

async function show(req, res) {
  var poll = await Polls.results(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Санал хураалт олдсонгүй' });
  res.json(poll);
}

async function store(req, res) {
  res.status(201).json(await actions.createPoll(req.user.id, req.body));
}

module.exports = { index, show, store };
