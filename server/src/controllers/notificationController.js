import Notification from '../models/Notification.js';
import { AppError, asyncHandler, buildPagination } from '../utils/helpers.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { unreadOnly } = req.query;

  const filter = { recipientUserRef: req.user._id };
  if (unreadOnly === 'true') filter.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientUserRef: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    unreadCount,
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientUserRef: req.user._id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
  if (!notif) throw new AppError('Notification not found.', 404);
  res.json({ success: true, data: notif });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientUserRef: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  res.json({ success: true, message: 'All notifications marked as read.' });
});
