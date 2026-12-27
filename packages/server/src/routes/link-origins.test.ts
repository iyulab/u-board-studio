import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createTestDb } from '../test-support/test-db.js';
import { createApp } from '../app.js';
import { createUser } from '../db/users.js';
import { createWorkspace, addWorkspaceUser } from '../db/workspaces.js';
import { signSession } from '../auth/session.js';
import { SESSION_COOKIE_NAME } from '../middleware/require-auth.js';
import { createBoard } from '../db/boards.js';
import { linkOriginsFromEnv } from '../link-origins.js';

const SECRET = 'test-secret-at-least-16-chars';

describe('linkOrigins in board answers', () => {
  it('tells the console and a share link alike which sites a link may open, and says nothing when the operator set none', async () => {
    const db = await createTestDb();
    const owner = await createUser(db, { email: 'owner@x.com', passwordHash: 'h', name: 'Owner' });
    const workspace = await createWorkspace(db, 'W1');
    await addWorkspaceUser(db, { workspaceId: workspace.id, userId: owner.id, role: 'owner' });
    const board = await createBoard(db, { actorUserId: owner.id, workspaceId: workspace.id, name: 'B' });
    const cookie = `${SESSION_COOKIE_NAME}=${signSession({ userId: owner.id, activeWorkspaceId: workspace.id, issuedAt: Date.now() }, SECRET)}`;
    const at = `/api/workspaces/${workspace.id}/boards/${board.id}`;
    for (const linkOrigins of [['https://records.example.com'], [], undefined]) {
      const app = createApp({ db, sessionSecret: SECRET, linkOrigins });
      const read = await request(app).get(at).set('Cookie', cookie);
      const { body: link } = await request(app).post(`${at}/share-tokens`).set('Cookie', cookie);
      const shared = await request(app).get(`/api/share/boards/${board.id}`).set('Authorization', `Bearer ${link.token}`);
      expect([read.status, shared.status]).toEqual([200, 200]);
      expect(read.body.linkOrigins).toEqual(linkOrigins);
      expect(shared.body.linkOrigins).toEqual(linkOrigins);
    }
  });
});

describe('linkOriginsFromEnv', () => {
  it('reads origins separated by commas or spaces, "none" as nowhere, and nothing as no list', () => {
    for (const unset of [undefined, '', ' , ']) expect(linkOriginsFromEnv(unset)).toBeUndefined();
    expect(linkOriginsFromEnv('none')).toEqual([]);
    expect(linkOriginsFromEnv('https://a.example.com, http://localhost:5000')).toEqual(['https://a.example.com', 'http://localhost:5000']);
  });

  it.each(['*', 'self', 'none https://a.example.com', 'ftp://a.example.com', 'https://a.example.com/', 'https://a.example.com/x', `https://${'u'}@a.example.com`, 'a.example.com', 'https://a.example.com:443'])('refuses %s', origin => {
    expect(() => linkOriginsFromEnv(origin)).toThrow(/UBOARD_LINK_ORIGINS/);
  });
});
