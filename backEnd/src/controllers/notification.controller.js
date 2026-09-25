import { asyncHandler } from "../utils/asyncHandler.js";
import { Notification } from "../models/notification.model.js";

const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);

  return res.status(200).json({
    count: notifications.length,
    notifications,
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const { notificationId } = req.params;

  await Notification.findByIdAndDelete(notificationId);

  return res.status(200).json({
    message: "Notification marked as read and removed",
  });
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    userId: req.user._id,
    isRead: false,
  });

  return res.status(200).json({ unreadCount: count });
});

export { getMyNotifications, markAsRead, getUnreadCount };
