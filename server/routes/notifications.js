const express = require("express");
const router = express.Router();

const verifyJWT = require("../middleware/verifyJWT");
const verifySSEAuth = require("../middleware/verifySSEAuth");

const {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAsRead,
  markAllAsRead,
  removeNotification,
  notificationStream,
} = require("../controllers/notificationControllers");

// SSE connection: dedicated authentication.
router.get("/stream", verifySSEAuth, notificationStream);

//  Ordinary notification endpoints.

// Retrieve notifications
router.get("/", verifyJWT, fetchNotifications);

// Retrieve unread count
router.get("/unread-count", verifyJWT, fetchUnreadNotificationCount);

// Mark all notifications as read
router.patch("/read-all", verifyJWT, markAllAsRead);

// Mark an individual notification as read
router.patch("/:id/read", verifyJWT, markAsRead);

// Delete an individual notification
router.delete("/:id", verifyJWT, removeNotification);

module.exports = router;
