const { randomUUID } = require('crypto');
const { db } = require('../config/firebase');
const { sendPushNotification } = require('../utils/notifications');
const { requireString, optionalString, isOneOf } = require('../utils/validate');
const { isStaff } = require('../middleware/auth');
const log = require('../utils/logger');

const AUDIENCES = ['everyone', 'students', 'staff'];
const DEFAULT_BROADCAST_TITLE = 'Campus Safety Announcement';
const WRITE_CHUNK = 400;

const MAX_NOTIFICATIONS = 100;

/**
 * Get user notifications
 */
const getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.uid;
    const snapshot = await db
      .ref('notifications')
      .orderByChild('recipientId')
      .equalTo(userId)
      .once('value');

    let notifications = [];
    snapshot.forEach((child) => notifications.push(child.val()));
    notifications.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
    notifications = notifications.slice(0, MAX_NOTIFICATIONS);

    res.json({ notifications, total: notifications.length });
  } catch (error) {
    log.error('notifications.list_failed', { err: error });
    res.status(500).json({ error: 'Failed to retrieve notifications.' });
  }
};

/**
 * Number of the caller's unread notifications (drives the tab badge).
 */
const getUnreadCount = async (req, res) => {
  try {
    const snapshot = await db
      .ref('notifications')
      .orderByChild('recipientId')
      .equalTo(req.user.uid)
      .once('value');

    let unread = 0;
    snapshot.forEach((child) => {
      const v = child.val();
      if (v && !v.isRead) unread++;
    });
    res.json({ unread });
  } catch (error) {
    log.error('notifications.unread_count_failed', { err: error });
    res.status(500).json({ error: 'Failed to retrieve notifications.' });
  }
};

/**
 * Mark one of the caller's own notifications as read.
 */
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const ref = db.ref(`notifications/${id}`);
    const snapshot = await ref.once('value');
    if (!snapshot.exists()) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    if (snapshot.val().recipientId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized to update this notification.' });
    }
    await ref.update({ isRead: true });
    res.json({ message: 'Notification marked as read.' });
  } catch (error) {
    log.error('notifications.mark_read_failed', { err: error });
    res.status(500).json({ error: 'Failed to update notification.' });
  }
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.uid;
    const snapshot = await db
      .ref('notifications')
      .orderByChild('recipientId')
      .equalTo(userId)
      .once('value');

    const updates = {};
    snapshot.forEach((child) => {
      updates[`notifications/${child.key}/isRead`] = true;
    });

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }
    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    log.error('notifications.mark_all_read_failed', { err: error });
    res.status(500).json({ error: 'Failed to update notifications.' });
  }
};

/**
 * Staff only: send an announcement to everyone, to students or to staff.
 * Each recipient gets an in-app notification (so it is still there if the
 * push is missed or alerts are switched off) and a push. An audit record is
 * kept under `announcements`.
 */
const broadcast = async (req, res) => {
  try {
    const { title, message, audience = 'everyone' } = req.body || {};

    const messageResult = requireString(message, { field: 'Message', min: 5, max: 300 });
    if (messageResult.error) return res.status(400).json({ error: messageResult.error });
    const titleResult = optionalString(title === '' ? undefined : title, { field: 'Title', min: 3, max: 60 });
    if (titleResult.error) return res.status(400).json({ error: titleResult.error });
    if (!isOneOf(audience, AUDIENCES)) {
      return res.status(400).json({ error: 'Invalid audience.' });
    }

    const finalTitle = titleResult.value || DEFAULT_BROADCAST_TITLE;
    const announcementId = randomUUID();
    const timestamp = new Date().toISOString();

    const snapshot = await db.ref('users').once('value');
    const recipients = [];
    snapshot.forEach((child) => {
      const v = child.val();
      if (!v || typeof v !== 'object') return;
      const staff = isStaff(v.role);
      if (audience === 'students' && staff) return;
      if (audience === 'staff' && !staff) return;
      recipients.push({ uid: child.key, pushToken: v.pushToken || v.fcmToken || null });
    });

    await db.ref(`announcements/${announcementId}`).set({
      announcementId,
      title: finalTitle,
      message: messageResult.value,
      audience,
      sentBy: req.user.uid,
      timestamp,
      recipients: recipients.length,
    });

    for (let i = 0; i < recipients.length; i += WRITE_CHUNK) {
      const updates = {};
      recipients.slice(i, i + WRITE_CHUNK).forEach(({ uid }) => {
        const notificationId = randomUUID();
        updates[`notifications/${notificationId}`] = {
          notificationId,
          recipientId: uid,
          incidentId: announcementId,
          type: 'announcement',
          title: finalTitle,
          message: messageResult.value,
          timestamp,
          isRead: false,
        };
      });
      await db.ref().update(updates);
    }

    const push = await sendPushNotification(
      recipients.map((r) => r.pushToken).filter(Boolean),
      finalTitle,
      messageResult.value,
      { type: 'announcement', announcementId }
    );
    log.info('announcement.sent', { announcementId, audience, recipients: recipients.length, push, by: req.user.uid });

    res.status(201).json({
      message: 'Announcement sent.',
      announcementId,
      recipients: recipients.length,
      push,
    });
  } catch (error) {
    log.error('announcement.failed', { err: error });
    res.status(500).json({ error: 'Failed to send the announcement.' });
  }
};

module.exports = { broadcast, getUserNotifications, getUnreadCount, markAsRead, markAllAsRead };
