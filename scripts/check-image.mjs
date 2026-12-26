#!/usr/bin/env node
// check-image.mjs
// Builds the container image — the product as it is installed — and checks it the way an
// installation meets it: it starts with only its required settings and an embedded database,
// answers the smoke checks (scripts/smoke.mjs) from the outside, and stops cleanly when told to
// (`docker stop` sends SIGTERM; a server that ignores it is killed after the timeout, exit 137).
// Then it upgrades one: the newest published image makes an account, a data source with a credential and a
// board in an embedded database, and this build starts on that data, reads all of it and saves again.
// Every other check starts from an empty database, where a schema step or an engine that cannot open
// what an earlier version wrote goes unseen.
// Needs Docker and the registry. Removes its containers, volume and image afterwards; the published
// image stays, for the next run.
//
// Usage:
//   npm run check:image

import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { smoke } from './smoke.mjs';

const START_TIMEOUT_MS = 60_000;

/** What an installation upgrades from: the newest release there is — before this version is published, the one before it. */
const PUBLISHED = 'ghcr.io/iyulab/u-board:latest';

function docker(args, { quiet = false } = {}) {
  const r = spawnSync('docker', args, { encoding: 'utf8', stdio: quiet ? 'pipe' : ['ignore', 'inherit', 'inherit'] });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`docker ${args[0]} failed (exit ${r.status})${quiet ? `: ${r.stderr.trim()}` : ''}`);
  return quiet ? r.stdout.trim() : '';
}

/** The host port `docker port` reports for the container's port 4000 (`127.0.0.1:49153`, or an
 *  IPv6 line besides it). */
export function hostPort(dockerPortOutput) {
  const match = /:(\d+)\s*$/m.exec(dockerPortOutput.split('\n')[0] ?? '');
  if (!match) throw new Error(`no host port in "${dockerPortOutput}"`);
  return Number(match[1]);
}

async function waitForHealth(base) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`${base}/health`, { signal: AbortSignal.timeout(2_000) })).status === 200) return;
    } catch {
      // not listening yet
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`the server did not answer ${base}/health within ${START_TIMEOUT_MS / 1000} s`);
}

/** Starts an image on a database path with the settings an installation must give; answers its address once it is up. */
async function start(name, image, { database, secrets, volume }) {
  docker(
    [
      'run', '-d', '--name', name, '-p', '127.0.0.1::4000',
      ...(volume ? ['-v', volume] : []),
      '-e', `UBOARD_DATABASE_URL=${database}`,
      '-e', `UBOARD_SESSION_SECRET=${secrets.session}`,
      '-e', `UBOARD_SECRETS_KEY=${secrets.key}`,
      image,
    ],
    { quiet: true }
  );
  const base = `http://127.0.0.1:${hostPort(docker(['port', name, '4000'], { quiet: true }))}`;
  await waitForHealth(base);
  return base;
}

const newSecrets = () => ({ session: randomBytes(24).toString('base64url'), key: randomBytes(32).toString('base64url') });

/** A signed-in caller of one server's API: throws on any answer that is not a success, naming the request. */
function caller(base) {
  let cookie;
  return async (method, path, body) => {
    const res = await fetch(`${base}/api${path}`, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
      ...(body && { body: JSON.stringify(body) }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${path} answered ${res.status} ${text.slice(0, 200)}`);
    const set = res.headers.getSetCookie().map(c => c.split(';')[0]);
    if (set.length > 0) cookie = set.join('; ');
    return text ? JSON.parse(text) : undefined;
  };
}

/** Makes an installation with the published image, then starts `image` on the same data: what was made must be there, and
 *  a save must work. Throws with what went wrong. */
export async function upgrade(image, name) {
  const secrets = newSecrets();
  const place = { database: '/data/u-board', secrets, volume: `${name}:/data` };
  const account = { email: 'owner@example.com', password: 'upgrade-check-1' };
  const document = {
    parts: { title: { as: 'label', title: 'Made before the upgrade' } },
    layout: { kind: 'canvas', size: [400, 200], place: { title: [20, 20] } },
  };

  const before = caller(await start(name, PUBLISHED, place));
  const { workspaceId } = await before('POST', '/auth/signup', { ...account, name: 'Owner' });
  const source = await before('POST', `/workspaces/${workspaceId}/connectors`, {
    name: 'Plant', baseUrl: 'https://plant.example.com', authType: 'bearer', authValue: 'plant-token',
  });
  const board = await before('POST', `/workspaces/${workspaceId}/boards`, { name: 'Line' });
  const boardPath = `/workspaces/${workspaceId}/boards/${board.id}`;
  await before('PUT', boardPath, { document });
  const { token } = await before('POST', `${boardPath}/share-tokens`);
  docker(['stop', name], { quiet: true });
  docker(['rm', name], { quiet: true });

  const base = await start(name, image, place);
  const after = caller(base);
  await after('POST', '/auth/login', account);
  const kept = await after('GET', boardPath);
  if (kept.document?.parts?.title?.title !== document.parts.title.title) throw new Error(`the board came back as ${JSON.stringify(kept).slice(0, 200)}`);
  const { connectors } = await after('GET', `/workspaces/${workspaceId}/connectors`);
  if (!connectors.some(c => c.id === source.id)) throw new Error('the data source is gone');
  const shared = await fetch(`${base}/api/share/boards/${board.id}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!shared.ok) throw new Error(`the share link answered ${shared.status}`);
  await after('PUT', boardPath, { document: { ...document, parts: { title: { as: 'label', title: 'Saved after it' } } } });
}

async function main() {
  const tag = `u-board-check:${process.pid}`;
  const name = `u-board-check-${process.pid}`;
  const upgraded = `${name}-upgrade`;
  let running;
  let failed = false;
  try {
    console.log(`Building ${tag} …`);
    docker(['build', '-f', 'packages/server/Dockerfile', '-t', tag, '.']);
    running = name;
    const base = await start(name, tag, { database: '/tmp/u-board', secrets: newSecrets() });

    const results = await smoke(base);
    for (const r of results) console.log(`${r.problem ? 'FAIL' : 'ok  '}  ${r.name} (${r.path})${r.problem ? ` — ${r.problem}` : ''}`);
    if (results.some(r => r.problem)) failed = true;

    const stopStarted = Date.now();
    docker(['stop', name], { quiet: true });
    const stopMs = Date.now() - stopStarted;
    const exitCode = docker(['inspect', name, '--format', '{{.State.ExitCode}}'], { quiet: true });
    const stopProblem = exitCode !== '0' ? `exited ${exitCode} (137: killed — SIGTERM not handled)` : undefined;
    console.log(`${stopProblem ? 'FAIL' : 'ok  '}  stops on SIGTERM (${stopMs} ms)${stopProblem ? ` — ${stopProblem}` : ''}`);
    if (stopProblem) failed = true;

    docker(['pull', '-q', PUBLISHED], { quiet: true });
    const from = docker(['inspect', PUBLISHED, '--format', '{{index .Config.Labels "org.opencontainers.image.version"}}'], { quiet: true });
    running = upgraded;
    await upgrade(tag, upgraded);
    console.log(`ok    starts on the data of ${from}, the newest release: signs in, reads the board, its source and its share link, saves`);
  } catch (err) {
    console.error(err.message);
    failed = true;
    if (running) spawnSync('docker', ['logs', '--tail', '40', running], { stdio: 'inherit' });
  } finally {
    spawnSync('docker', ['rm', '-f', name, upgraded], { stdio: 'ignore' });
    spawnSync('docker', ['volume', 'rm', upgraded], { stdio: 'ignore' });
    spawnSync('docker', ['rmi', tag], { stdio: 'ignore' });
  }
  console.log(failed ? '\nThe image check failed.' : '\nThe image builds, serves, stops and upgrades as installed.');
  process.exitCode = failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
