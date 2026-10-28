import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';

describe('TBI Backend API Endpoints (Integration / Mock HTTP Tests)', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  it('GET /health returns status ok with mockMode indicator', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.mockMode).toBe(true);
  });

  it('POST /auth/otp sends mock OTP for 10-digit phone', async () => {
    const res = await request(app)
      .post('/auth/otp')
      .send({ phone: '9876543210' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.mockOtp).toBe('123456');
  });

  it('POST /auth/verify verifies OTP and returns user + mock token', async () => {
    const res = await request(app)
      .post('/auth/verify')
      .send({ phone: '9876543210', otp: '123456', role: 'volunteer' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
  });

  it('GET /credits returns wallet balance and transaction ledger', async () => {
    const res = await request(app)
      .get('/credits')
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.balanceHours).toBe(12);
    expect(res.body.data.entries.length).toBeGreaterThan(0);
  });

  it('POST /donations returns mock 80G tax receipt', async () => {
    const res = await request(app)
      .post('/donations')
      .send({ amount: 1000, method: 'upi', donorName: 'Riya' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.receiptNo).toMatch(/^TBI-80G-/);
    expect(res.body.data.amount).toBe(1000);
  });

  it('GET /admin/summary enforces role check (403 for volunteer, 200 for unit_admin)', async () => {
    // 1. Volunteer attempt -> 403 Forbidden
    const forbiddenRes = await request(app)
      .get('/admin/summary')
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');

    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.message).toContain('Access denied');

    // 2. Unit Admin attempt -> 200 OK
    const allowedRes = await request(app)
      .get('/admin/summary')
      .set('x-mock-user-id', 'u-adm-1')
      .set('x-mock-role', 'unit_admin');

    expect(allowedRes.status).toBe(200);
    expect(allowedRes.body.success).toBe(true);
    expect(allowedRes.body.data.pendingApprovals).toBe(12);
    expect(allowedRes.body.data.hoursServed).toBeGreaterThan(0);
  });
});
