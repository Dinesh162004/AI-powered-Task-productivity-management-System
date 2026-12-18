import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_only_ephemeral_secret_value_for_automated_suite';
process.env.AI_PROVIDER = 'mock';

const { default: app } = await import('../src/app.js');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('AI-Powered Task & Productivity Management API', () => {
  let userAToken = '';
  let userBToken = '';
  let createdTaskId = '';
  let createdSubtaskId = '';

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  describe('Authentication & Authorization', () => {
    it('rejects invalid registration input with 400 and field details', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(Array.isArray(res.body.details));
      assert.ok(res.body.details.length >= 2);
    });

    it('registers User A and returns JWT without exposing password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Developer',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.token);
      assert.equal(res.body.data.user.email, 'alice@example.com');
      assert.equal(res.body.data.user.password, undefined);
      userAToken = res.body.data.token;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 409);
    });

    it('rejects wrong password on login with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongpassword',
      });
      assert.equal(res.status, 401);
    });

    it('logs in User A and accesses /api/auth/me', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(loginRes.status, 200);
      assert.ok(loginRes.body.data.token);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.user.name, 'Alice Developer');
    });

    it('blocks unauthenticated requests to private routes', async () => {
      const res = await request(app).get('/api/tasks');
      assert.equal(res.status, 401);
    });

    it('registers User B for data isolation tests', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bob Reviewer',
        email: 'bob@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 201);
      userBToken = res.body.data.token;
    });
  });

  describe('Task CRUD, Search, Filter, Sort & User Isolation', () => {
    it('creates tasks with priority, status, deadline, category, and subtasks', async () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      const futureDate = new Date(Date.now() + 3 * 86400000).toISOString();

      const res1 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'Build REST API authentication',
          description: 'Implement JWT auth and protected endpoints',
          priority: 'urgent',
          status: 'in_progress',
          category: 'Development',
          deadline: pastDate,
          subtasks: [
            { title: 'Create User model' },
            { title: 'Add JWT middleware' },
          ],
        });

      assert.equal(res1.status, 201);
      createdTaskId = res1.body.data.task._id;
      createdSubtaskId = res1.body.data.task.subtasks[0]._id;

      const res2 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'Prepare sprint demo slides',
          priority: 'low',
          status: 'completed',
          category: 'Work',
          deadline: futureDate,
        });
      assert.equal(res2.status, 201);

      const res3 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'Study MongoDB indexing',
          priority: 'high',
          status: 'todo',
          category: 'Learning',
          deadline: futureDate,
        });
      assert.equal(res3.status, 201);
    });

    it('prevents User B from viewing, updating, or deleting User A tasks', async () => {
      const listRes = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${userBToken}`);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.count, 0);

      const getRes = await request(app)
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userBToken}`);
      assert.equal(getRes.status, 404);

      const patchRes = await request(app)
        .patch(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ title: 'Hijacked' });
      assert.equal(patchRes.status, 404);

      const delRes = await request(app)
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userBToken}`);
      assert.equal(delRes.status, 404);
    });

    it('supports search, filtering, and sorting', async () => {
      const searchRes = await request(app)
        .get('/api/tasks?search=MongoDB')
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.count, 1);
      assert.equal(searchRes.body.data.tasks[0].title, 'Study MongoDB indexing');

      const overdueRes = await request(app)
        .get('/api/tasks?overdue=true')
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(overdueRes.status, 200);
      assert.equal(overdueRes.body.count, 1);
      assert.equal(overdueRes.body.data.tasks[0]._id, createdTaskId);

      const sortRes = await request(app)
        .get('/api/tasks?sortBy=priority&sortOrder=desc')
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(sortRes.status, 200);
      assert.equal(sortRes.body.data.tasks[0].priority, 'urgent');
      assert.equal(sortRes.body.data.tasks[2].priority, 'low');
    });

    it('toggles subtasks and updates tasks', async () => {
      const toggleRes = await request(app)
        .patch(`/api/tasks/${createdTaskId}/subtasks/${createdSubtaskId}/toggle`)
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(toggleRes.status, 200);
      assert.equal(toggleRes.body.data.task.subtasks[0].completed, true);

      const updateRes = await request(app)
        .patch(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'completed' });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.task.status, 'completed');
      assert.ok(updateRes.body.data.task.completedAt);
    });

    it('returns accurate task statistics', async () => {
      const statsRes = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(statsRes.status, 200);
      const { stats } = statsRes.body.data;
      assert.equal(stats.total, 3);
      assert.equal(stats.completed, 2);
      assert.equal(stats.todo, 1);
      assert.equal(stats.completionRate, 67);
    });

    it('deletes a task', async () => {
      const delRes = await request(app)
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(delRes.status, 200);

      const checkRes = await request(app)
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(checkRes.status, 404);
    });
  });

  describe('AI Integration Endpoints', () => {
    it('generates task description and metadata suggestions', async () => {
      const res = await request(app)
        .post('/api/ai/generate-description')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Deploy Node.js backend to production', category: 'Development' });
      assert.equal(res.status, 200);
      assert.ok(res.body.data.description.length > 20);
      assert.equal(res.body.data.isMock, true);
    });

    it('breaks a large task into actionable subtasks', async () => {
      const res = await request(app)
        .post('/api/ai/breakdown')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Build React analytics dashboard', category: 'Development' });
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.body.data.steps));
      assert.ok(res.body.data.steps.length >= 3);
    });

    it('returns AI productivity insights for the authenticated user', async () => {
      const res = await request(app)
        .get('/api/ai/insights')
        .set('Authorization', `Bearer ${userAToken}`);
      assert.equal(res.status, 200);
      assert.ok(res.body.data.summary);
      assert.ok(Array.isArray(res.body.data.suggestions));
    });
  });
});

