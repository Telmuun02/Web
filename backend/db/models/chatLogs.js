/**
 * ChatLogs - чатботын яриа (chat_logs хүснэгт, migrations/0027_chat_logs.sql). Асуулт, хариулт хос бүр нэг мөр
 *
 * base: all, find, where, create, update, remove
 * add(role, userId, question, answer, tools) - нэг ярилцлага хадгална. role: 'admin' | 'resident',
 *   tools: ботын дуудсан функцүүд [{ name, input }] (хоосон бол NULL)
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
