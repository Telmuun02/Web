/**
 * Хурал (meetings): удахгүй болох хурлууд, дараагийн хурал.
 */

var db = require('..');
var { now } = require('../sql');
var createModel = require('./base');

var base = createModel('meetings');

async function agendaOf(meetingId) {
  return db('meeting_agenda as a')
    .leftJoin('polls as p', 'p.id', 'a.poll_id')
    .select('a.id', 'a.position', 'a.title', 'a.description', 'a.poll_id', 'p.title as poll_title')
    .where('a.meeting_id', meetingId)
    .orderBy('a.position');
}

async function upcoming(entranceId) {
  return db('meetings')
    .where('ends_at', '>', now())
    .where(function () {
      this.whereNull('entrance_id');
      if (entranceId) this.orWhere('entrance_id', entranceId);
    })
    .orderBy('starts_at');
}

async function next(entranceId) {
  var [meeting] = await upcoming(entranceId);
  if (!meeting) return null;
  return { ...meeting, online: Boolean(meeting.online), agenda: await agendaOf(meeting.id) };
}

module.exports = { ...base, upcoming, next };
