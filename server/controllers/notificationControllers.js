const {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../services/notificationService");

const {
  addClient,
  removeClient,
} = require("../services/notificationStreamService");

// Get notifications

const fetchNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
      50,
    );

    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);

    // Retrieve one extra record to determine whether
    // another page of notifications exists.
    const results = await getNotifications(userId, limit + 1, offset);

    const hasMore = results.length > limit;

    const notifications = hasMore ? results.slice(0, limit) : results;

    res.status(200).json({
      success: true,
      notifications,
      pagination: {
        limit,
        offset,
        hasMore,
        nextOffset: hasMore ? offset + limit : null,
      },
    });
  } catch (error) {
    console.error("Fetch notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications.",
    });
  }
};

// Get unread notification count
const fetchUnreadNotificationCount = async (req, res) => {
  try {
    const unreadCount = await getUnreadNotificationCount(req.user.id);

    res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error("Unread notification count error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve unread notification count.",
    });
  }
};

// Mark an individual notification as read
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const updated = await markNotificationAsRead(id, req.user.id);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Notification not found or already read.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    const updatedCount = await markAllNotificationsAsRead(req.user.id);

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      updatedCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notifications.",
    });
  }
};

// Delete an individual notification
const removeNotification = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const deleted = await deleteNotification(id, req.user.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete notification.",
    });
  }
};

// Establish SSE connection

const notificationStream = (req, res) => {
  const userId = req.user.id;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  res.flushHeaders?.();

  // Tell the browser how long to wait before reconnecting.
  res.write("retry: 5000\n\n");

  // Initial connection event.
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      connected: true,
    })}\n\n`,
  );

  addClient(userId, res);

  let heartbeat;

  const cleanup = () => {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }

    removeClient(userId, res);
  };

  // Heartbeat to keep the connection alive.
  heartbeat = setInterval(() => {
    if (res.destroyed || res.writableEnded) {
      cleanup();
      return;
    }

    try {
      res.write(": heartbeat\n\n");
    } catch (error) {
      cleanup();
      res.destroy();
    }
  }, 25000);

  // Clean up when the response connection closes.
  res.on("close", cleanup);

  // Handle response errors.
  res.on("error", (error) => {
    console.error("Notification stream response error:", error);
    cleanup();
  });
};

module.exports = {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAsRead,
  markAllAsRead,
  removeNotification,
  notificationStream,
};
