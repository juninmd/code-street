const request = require('supertest');
const app = require('../index');
const db = require('../db');

describe('Unknown API routes', () => {
    afterAll((done) => { db.close(done); });

    it('return a JSON 404 instead of the SPA shell', async () => {
        const res = await request(app).get('/api/does-not-exist');
        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ error: 'Not found' });
    });
});
