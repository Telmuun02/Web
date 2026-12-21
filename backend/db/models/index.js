/**
 * Бүх model-ийг нэг дор экспортолно. require('db/models')-оос { Units, Requests, ... } гэж авна.
 */

module.exports = {
  Units: require('./units'),
  Users: require('./users'),
  Invoices: require('./invoices'),
  Payments: require('./payments'),
  Fees: require('./fees'),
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
