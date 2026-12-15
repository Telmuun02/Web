/**
 * Чатботын ярианы бүртгэл (chat_logs) хадгална.
 */

var db = require('..');
var createModel = require('./base');

var base = createModel('chat_logs', { timestamps: false });

async function add(role, userId, question, answer, tools) {
  await db('chat_logs').insert({
    role: role,
    user_id: userId,
    question: question,
    answer: answer,
    tools: tools && tools.length ? JSON.stringify(tools) : null,
  });
}

module.exports = { ...base, add };
