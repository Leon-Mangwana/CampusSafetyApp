const request = require('supertest');
const { setupApp, iso } = require('./helpers/app');

describe('notification routes', () => {
  let ctx;
  beforeEach(() => {
    ctx = setupApp({
      notifications: {
        n1: { notificationId: 'n1', recipientId: 'student2', message: 'a', isRead: false, timestamp: iso(2000) },
        n2: { notificationId: 'n2', recipientId: 'student2', message: 'b', isRead: false, timestamp: iso(1000) },
        n3: { notificationId: 'n3', recipientId: 'student1', message: 'c', isRead: false, timestamp: iso(500) },
      },
    });
  });

  const as = (who) => `Bearer ${ctx.tokens[who]}`;

  it('lists only the caller’s notifications, newest first', async () => {
    const res = await request(ctx.app).get('/api/notifications').set('Authorization', as('student2'));
    expect(res.status).toBe(200);
    expect(res.body.notifications.map((n) => n.notificationId)).toEqual(['n2', 'n1']);
  });

  it('counts only the caller’s unread notifications', async () => {
    const count = async (who) =>
      (await request(ctx.app).get('/api/notifications/unread-count').set('Authorization', as(who))).body.unread;
    expect(await count('student2')).toBe(2);
    await request(ctx.app).put('/api/notifications/n1/read').set('Authorization', as('student2'));
    expect(await count('student2')).toBe(1);
    expect(await count('student1')).toBe(1);
    expect(await count('officer1')).toBe(0);
    expect((await request(ctx.app).get('/api/notifications/unread-count')).status).toBe(401);
  });

  describe('POST /api/notifications/broadcast', () => {
    const send = (who, body) =>
      request(ctx.app).post('/api/notifications/broadcast').set('Authorization', as(who)).send(body);
    const announcementsFor = (uid) =>
      Object.values(ctx.db._get('notifications')).filter((n) => n.recipientId === uid && n.type === 'announcement');

    it('is staff only and validates input', async () => {
      expect((await send('student1', { message: 'Campus is closed today.' })).status).toBe(403);
      expect((await send('officer1', { message: 'hi' })).status).toBe(400);
      expect((await send('officer1', { message: 'x'.repeat(301) })).status).toBe(400);
      expect((await send('officer1', { message: 'Campus is closed today.', audience: 'parents' })).status).toBe(400);
      expect((await send('officer1', { message: 'Campus is closed today.', title: 'x'.repeat(61) })).status).toBe(400);
      expect(announcementsFor('student1')).toHaveLength(0);
    });

    it('stores a notification for every recipient, pushes, and keeps an audit record', async () => {
      ctx.sentPush.length = 0;
      const res = await send('officer1', { title: 'Gate closed', message: 'The main gate is closed until 6pm.' });
      expect(res.status).toBe(201);
      expect(res.body.recipients).toBe(4);
      for (const uid of ['student1', 'student2', 'officer1', 'admin1']) {
        expect(announcementsFor(uid)).toHaveLength(1);
      }
      expect(announcementsFor('student1')[0]).toMatchObject({
        title: 'Gate closed', message: 'The main gate is closed until 6pm.', isRead: false,
      });
      expect(ctx.sentPush.map((m) => m.to).sort()).toEqual(
        ['ExponentPushToken[o1]', 'ExponentPushToken[s1]', 'ExponentPushToken[s2]']);
      expect(ctx.sentPush[0]).toMatchObject({ title: 'Gate closed', data: { type: 'announcement' } });
      expect(ctx.db._get(`announcements/${res.body.announcementId}`)).toMatchObject({
        sentBy: 'officer1', audience: 'everyone', recipients: 4,
      });
    });

    it('respects the audience and applies a default title', async () => {
      const res = await send('admin1', { message: 'Staff briefing at 8am tomorrow.', audience: 'staff' });
      expect(res.body.recipients).toBe(2);
      expect(announcementsFor('student1')).toHaveLength(0);
      expect(announcementsFor('officer1')[0].title).toBe('Campus Safety Announcement');

      await send('admin1', { message: 'Exams start on Monday, travel safely.', audience: 'students' });
      expect(announcementsFor('student2')).toHaveLength(1);
      expect(announcementsFor('officer1')).toHaveLength(1);
    });

    it('limits how many a staff member can send per hour', async () => {
      for (let i = 0; i < 5; i++) {
        expect((await send('officer1', { message: 'Campus is closed today.', audience: 'staff' })).status).toBe(201);
      }
      expect((await send('officer1', { message: 'Campus is closed today.', audience: 'staff' })).status).toBe(429);
      expect((await send('admin1', { message: 'Campus is closed today.', audience: 'staff' })).status).toBe(201);
    });
  });

  it('enforces ownership on mark-as-read', async () => {
    expect((await request(ctx.app).put('/api/notifications/n1/read').set('Authorization', as('student1'))).status).toBe(403);
    expect((await request(ctx.app).put('/api/notifications/missing/read').set('Authorization', as('student1'))).status).toBe(404);
    expect((await request(ctx.app).put('/api/notifications/n1/read').set('Authorization', as('student2'))).status).toBe(200);
    expect(ctx.db._get('notifications/n1/isRead')).toBe(true);
    expect(ctx.db._get('notifications/n2/isRead')).toBe(false);
  });

  it('marks all of the caller’s notifications read and nobody else’s', async () => {
    const res = await request(ctx.app).put('/api/notifications/read-all').set('Authorization', as('student2'));
    expect(res.status).toBe(200);
    expect(ctx.db._get('notifications/n1/isRead')).toBe(true);
    expect(ctx.db._get('notifications/n2/isRead')).toBe(true);
    expect(ctx.db._get('notifications/n3/isRead')).toBe(false);
  });
});
