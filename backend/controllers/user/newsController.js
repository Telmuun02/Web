var { Announcements, Polls, Meetings } = require('../../db/models');
var actions = require('../../services/actions');
var { currentResident, noUnit } = require('./helpers');
var log = require('../../lib/logger').child({ module: 'user/news' });

async function index(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var [posts, polls, myVotes, meeting] = await Promise.all([
    Announcements.forEntrance(me.unit.entrance_id, 30),
    Polls.list(me.unit.entrance_id),
    Polls.votesOfUnit(me.unit.id),
    Meetings.next(me.unit.entrance_id),
  ]);

  var active = await Polls.results(polls.filter(function (p) { return p.status === 'active'; }).map(function (p) { return p.id; }));

  var past = polls
    .filter(function (p) { return p.status === 'ended'; })
    .slice(0, 5)
    .map(function (p) {
      return {
        id: p.id,
        title: p.title,
        ends_at: p.ends_at,
        comment_count: p.comment_count,
        yes_percent: p.votes ? Math.round((p.yes_votes / p.votes) * 100) : 0,
        turnout_percent: p.turnout_percent,
        passed: p.turnout_percent >= p.threshold_percent && p.yes_votes * 2 > p.votes,
      };
    });

  log.debug({ id: me.user.id, posts: posts.length, active: active.length }, 'Зарлал хуудас');

  res.json({
    posts: posts,
    active_polls: active.map(function (p) {
      return { ...p, my_option_id: myVotes[p.id] || null };
    }),
    past_polls: past,
    meeting_votes: meeting
      ? meeting.agenda
        .filter(function (a) { return a.poll_id; })
        .map(function (a) { return { meeting_id: meeting.id, starts_at: meeting.starts_at, title: a.poll_title }; })
      : [],
  });
}

async function vote(req, res) {
  res.status(201).json(await actions.vote(req.user.id, req.params.id, req.body.option_id));
}

module.exports = { index, vote };
