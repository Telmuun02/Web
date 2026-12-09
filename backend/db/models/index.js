/**
 * Бүх model-ийг нэг дороос экспортлоно
 *   var { Units, Invoices } = require('../db/models');
 *
 * Units, Users, Invoices, Payments, Requests, Polls,
 * Announcements, Buildings, Entrances, Admins, Meetings, Expenses, Messages, Comments, RoomItems, Recordings, Notifications, PublishedReports, Logs, Alerts, Sim, ChatLogs
 */

module.exports = {
  Units: require('./units'),
  Users: require('./users'),
  Invoices: require('./invoices'),
  Payments: require('./payments'),
  Requests: require('./requests'),
  Polls: require('./polls'),
  Announcements: require('./announcements'),
  Buildings: require('./buildings'),
  Entrances: require('./entrances'),
  Admins: require('./admins'),
  Meetings: require('./meetings'),
  Expenses: require('./expenses'),
  Messages: require('./messages'),
  Comments: require('./comments'),
  RoomItems: require('./roomItems'),
  Recordings: require('./recordings'),
  Notifications: require('./notifications'),
  PublishedReports: require('./publishedReports'),
  Logs: require('./logs'),
  Alerts: require('./alerts'),
  Sim: require('./sim'),
  ChatLogs: require('./chatLogs'),
};
