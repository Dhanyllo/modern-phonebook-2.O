const db = require("../config/config");

const { broadcastToUser } = require("./notificationStreamService");

// Create a notification
const createNotification = async ({
  userId,
  type,
  title,
  message,
  link = null,
}) => {
  const query = `
    INSERT INTO notifications
      (user_id, type, title, message, link)
    VALUES (?, ?, ?, ?, ?)
  `;

  const [result] = await db.execute(query, [
    userId,
    type,
    title,
    message,
    link,
  ]);

  // Construct the newly created notification.
  const notification = {
    id: result.insertId,
    user_id: userId,
    type,
    title,
    message,
    link,
    is_read: false,
    created_at: new Date(),
    read_at: null,
  };

  // Broadcast the notification to the user's active SSE connections.
  broadcastToUser(userId, "notification", notification);

  return notification;
};

// Retrieve notifications for a user
const getNotifications = async (userId, limit = 20, offset = 0) => {
  const query = `
    SELECT
      id,
      type,
      title,
      message,
      link,
      is_read,
      created_at,
      read_at
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await db.execute(query, [userId, limit, offset]);

  return rows;
};

// Get unread notification count
const getUnreadNotificationCount = async (userId) => {
  const query = `
    SELECT COUNT(*) AS unreadCount
    FROM notifications
    WHERE user_id = ?
      AND is_read = FALSE
  `;

  const [rows] = await db.execute(query, [userId]);

  return Number(rows[0].unreadCount);
};

// Mark an individual notification as read
const markNotificationAsRead = async (notificationId, userId) => {
  const query = `
    UPDATE notifications
    SET
      is_read = TRUE,
      read_at = CURRENT_TIMESTAMP
    WHERE id = ?
      AND user_id = ?
      AND is_read = FALSE
  `;

  const [result] = await db.execute(query, [notificationId, userId]);

  return result.affectedRows > 0;
};

// Mark all notifications as read
const markAllNotificationsAsRead = async (userId) => {
  const query = `
    UPDATE notifications
    SET
      is_read = TRUE,
      read_at = CURRENT_TIMESTAMP
    WHERE user_id = ?
      AND is_read = FALSE
  `;

  const [result] = await db.execute(query, [userId]);

  return result.affectedRows;
};

// Delete an individual notification
const deleteNotification = async (notificationId, userId) => {
  const query = `
    DELETE FROM notifications
    WHERE id = ?
      AND user_id = ?
  `;

  const [result] = await db.execute(query, [notificationId, userId]);

  return result.affectedRows > 0;
};

module.exports = {
  createNotification,
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};
