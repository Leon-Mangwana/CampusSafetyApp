const request = require('supertest');
const { setupApp, token, iso } = require('./helpers/app');

describe('auth routes', () => {
  let ctx;
  beforeEach(() => {
    ctx = setupApp();
  });

  describe('POST /api/auth/register', () => {
    const valid = { email: 'new@msu.ac.zw', password: 'secret12', fullName: 'New Person', phone: '0771111111' };

    it('creates a student and ignores a supplied role', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ ...valid, role: 'admin' });
      expect(res.status).toBe(201);
      expect(ctx.db._get(`users/${res.body.userId}/role`)).toBe('student');
      expect(ctx.db._get(`users/${res.body.userId}/pushToken`)).toBeNull();
    });

    it.each([
      ['bad email', { ...valid, email: 'nope' }],
      ['short password', { ...valid, password: '1234567' }],
      ['long password', { ...valid, password: 'x'.repeat(129) }],
      ['short name', { ...valid, fullName: 'A' }],
      ['bad phone', { ...valid, phone: '12' }],
      ['bad contacts', { ...valid, emergencyContacts: [{ name: 'X', phone: '1' }] }],
      ['too many contacts', { ...valid, emergencyContacts: Array(6).fill({ name: 'X', phone: '0771111111' }) }],
    ])('rejects %s with 400', async (_label, body) => {
      const res = await request(ctx.app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
    });

    it('returns 409 for a duplicate email', async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
      const res = await request(ctx.app).post('/api/auth/register').send(valid);
      expect(res.status).toBe(409);
    });
  });

  describe('authentication', () => {
    it('rejects missing and invalid tokens', async () => {
      expect((await request(ctx.app).get('/api/auth/profile')).status).toBe(401);
      expect((await request(ctx.app).get('/api/auth/profile').set('Authorization', 'Bearer junk')).status).toBe(401);
    });

    it('returns the profile without device/location internals', async () => {
      const res = await request(ctx.app).get('/api/auth/profile').set('Authorization', `Bearer ${ctx.tokens.officer1}`);
      expect(res.status).toBe(200);
      expect(res.body.fullName).toBe('Officer One');
      expect(res.body).not.toHaveProperty('pushToken');
    });
  });

  describe('PUT /api/auth/users/:uid/role', () => {
    it('lists staff by default and searches every account by name or email', async () => {
      const get = (who, qs = '') =>
        request(ctx.app).get(`/api/auth/users${qs}`).set('Authorization', `Bearer ${ctx.tokens[who]}`);

      expect((await get('student1')).status).toBe(403);
      expect((await get('officer1')).status).toBe(403);

      const staff = await get('admin1');
      expect(staff.status).toBe(200);
      expect(staff.body.users.map((u) => u.uid)).toEqual(['admin1', 'officer1']);
      expect(staff.body.users[0]).toEqual({
        uid: 'admin1', fullName: 'Admin', email: 'a1@msu.ac.zw', role: 'admin', createdAt: null,
      });

      const found = await get('admin1', '?q=STUDENT');
      expect(found.body.users.map((u) => u.uid)).toEqual(['student1', 'student2']);
      expect(JSON.stringify(found.body)).not.toMatch(/pushToken|0771234567|Mum/);
      expect((await get('admin1', '?q=s2@msu')).body.users.map((u) => u.uid)).toEqual(['student2']);
      expect((await get('admin1', '?q=x')).status).toBe(400);
    });

    it('forbids non-admins', async () => {
      const res = await request(ctx.app)
        .put('/api/auth/users/student1/role')
        .set('Authorization', `Bearer ${ctx.tokens.officer1}`)
        .send({ role: 'admin' });
      expect(res.status).toBe(403);
    });

    it('lets an admin promote and sets a custom claim', async () => {
      const res = await request(ctx.app)
        .put('/api/auth/users/student1/role')
        .set('Authorization', `Bearer ${ctx.tokens.admin1}`)
        .send({ role: 'security' });
      expect(res.status).toBe(200);
      expect(ctx.db._get('users/student1/role')).toBe('security');
      expect(ctx.auth._users.get('student1').customClaims).toEqual({ role: 'security' });
    });

    it('rejects invalid roles and self-changes', async () => {
      const bad = await request(ctx.app)
        .put('/api/auth/users/student1/role')
        .set('Authorization', `Bearer ${ctx.tokens.admin1}`)
        .send({ role: 'god' });
      expect(bad.status).toBe(400);
      const self = await request(ctx.app)
        .put('/api/auth/users/admin1/role')
        .set('Authorization', `Bearer ${ctx.tokens.admin1}`)
        .send({ role: 'student' });
      expect(self.status).toBe(400);
    });

    it('falls back to the database role when the token has no claim', async () => {
      const res = await request(ctx.app)
        .put('/api/auth/users/student1/role')
        .set('Authorization', `Bearer ${JSON.stringify({ uid: 'admin1' })}`)
        .send({ role: 'security' });
      expect(res.status).toBe(200);
    });
  });

  describe('push token and presence', () => {
    it('stores and clears a push token', async () => {
      const auth = `Bearer ${ctx.tokens.student1}`;
      expect((await request(ctx.app).put('/api/auth/push-token').set('Authorization', auth).send({ pushToken: 'ExponentPushToken[new]' })).status).toBe(200);
      expect(ctx.db._get('users/student1/pushToken')).toBe('ExponentPushToken[new]');
      expect((await request(ctx.app).put('/api/auth/push-token').set('Authorization', auth).send({ pushToken: null })).status).toBe(200);
      expect(ctx.db._get('users/student1/pushToken')).toBeNull();
      expect((await request(ctx.app).put('/api/auth/push-token').set('Authorization', auth).send({ pushToken: 42 })).status).toBe(400);
    });

    it('writes rounded presence to a separate node and can clear it', async () => {
      const auth = `Bearer ${ctx.tokens.student1}`;
      const ok = await request(ctx.app).put('/api/auth/location').set('Authorization', auth).send({ latitude: -19.517612345, longitude: 29.833187654 });
      expect(ok.status).toBe(200);
      expect(ctx.db._get('presence/student1')).toMatchObject({ lat: -19.5176, lng: 29.8332 });
      expect(ctx.db._get('users/student1/lastLatitude')).toBeNull();

      const bad = await request(ctx.app).put('/api/auth/location').set('Authorization', auth).send({ latitude: 'x', longitude: 1 });
      expect(bad.status).toBe(400);

      const zero = await request(ctx.app).put('/api/auth/location').set('Authorization', auth).send({ latitude: 0, longitude: 0 });
      expect(zero.status).toBe(200);

      expect((await request(ctx.app).delete('/api/auth/location').set('Authorization', auth)).status).toBe(200);
      expect(ctx.db._get('presence/student1')).toBeNull();
    });
  });

  describe('DELETE /api/auth/account', () => {
    const nowSec = () => Math.floor(Date.now() / 1000);
    const fresh = (uid, extra = {}) => `Bearer ${token(uid, { auth_time: nowSec() - 30, ...extra })}`;
    const del = (authorization) =>
      request(ctx.app).delete('/api/auth/account').set('Authorization', authorization);

    it('requires a recent sign-in', async () => {
      const noAuthTime = await del(`Bearer ${ctx.tokens.student1}`);
      expect(noAuthTime.status).toBe(403);
      expect(noAuthTime.body.code).toBe('reauth_required');
      const stale = await del(`Bearer ${token('student1', { auth_time: nowSec() - 3600 })}`);
      expect(stale.status).toBe(403);
      expect(ctx.db._get('users/student1')).not.toBeNull();
    });

    it('refuses staff accounts', async () => {
      const res = await del(fresh('officer1', { role: 'security' }));
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('staff_account');
      // Role is also resolved from the database when the token has no claim.
      expect((await del(fresh('admin1'))).status).toBe(403);
      expect(ctx.db._get('users/officer1')).not.toBeNull();
      expect(ctx.db._get('users/admin1')).not.toBeNull();
    });

    it('removes personal data, scrubs SOS alerts and leaves other users alone', async () => {
      ctx.db._set('presence', { student1: { lat: 1, lng: 1, updatedAt: iso() }, student2: { lat: 2, lng: 2, updatedAt: iso() } });
      ctx.db._set('notifications', {
        n1: { notificationId: 'n1', recipientId: 'student1', message: 'x', timestamp: iso() },
        n2: { notificationId: 'n2', recipientId: 'student2', message: 'y', timestamp: iso() },
      });
      ctx.db._set('sosAlerts', {
        open: { alertId: 'open', userId: 'student1', userName: 'Student One', userPhone: '0771234567', emergencyContacts: [{ name: 'Mum', phone: '0772000000' }], status: 'active', timestamp: iso(1000) },
        old: { alertId: 'old', userId: 'student1', userName: 'Student One', userPhone: '0771234567', status: 'closed', timestamp: iso(5000) },
        other: { alertId: 'other', userId: 'student2', userName: 'Student Two', userPhone: '0771234568', status: 'active', timestamp: iso(2000) },
      });
      ctx.db._set('incidents', { i1: { incidentId: 'i1', type: 'theft', timestamp: iso() } });
      await ctx.auth.setCustomUserClaims('student1', {});

      const res = await del(fresh('student1'));
      expect(res.status).toBe(200);

      expect(ctx.db._get('users/student1')).toBeNull();
      expect(ctx.db._get('presence/student1')).toBeNull();
      expect(ctx.db._get('notifications/n1')).toBeNull();
      expect(ctx.auth._users.has('student1')).toBe(false);

      const open = ctx.db._get('sosAlerts/open');
      expect(open).toMatchObject({ status: 'closed', cancelledBy: 'user', userName: 'Deleted user' });
      expect(open.userId).toBeUndefined();
      expect(open.userPhone).toBeUndefined();
      expect(open.emergencyContacts).toBeUndefined();
      expect(ctx.db._get('sosAlerts/old/userName')).toBe('Deleted user');

      expect(ctx.db._get('users/student2')).not.toBeNull();
      expect(ctx.db._get('presence/student2')).not.toBeNull();
      expect(ctx.db._get('notifications/n2')).not.toBeNull();
      expect(ctx.db._get('sosAlerts/other')).toMatchObject({ userId: 'student2', userName: 'Student Two', status: 'active' });
      expect(ctx.db._get('incidents/i1')).not.toBeNull();
    });

    it('still succeeds when the Firebase Auth user is already gone', async () => {
      const res = await del(fresh('student2'));
      expect(res.status).toBe(200);
      expect(ctx.db._get('users/student2')).toBeNull();
    });
  });
});
