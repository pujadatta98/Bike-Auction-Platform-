import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import { app } from '../index';

describe('HTTP API Endpoints Integration Tests', () => {
  it('GET /health should return system status OK', async () => {
    const res = await supertest(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.services.api).toBe('UP');
  });

  it('GET /api/auctions should return list of auctions', async () => {
    const res = await supertest(app).get('/api/auctions');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.auctions)).toBe(true);
  });

  it('POST /api/auth/login with invalid credentials should fail', async () => {
    const res = await supertest(app).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });
});
