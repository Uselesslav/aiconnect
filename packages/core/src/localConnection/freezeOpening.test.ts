// Exercise the lifecycle of an Android tab while a connection changes state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCAL_PORTS } from './localPorts.ts';
import { handedOver } from './playedApp.testing.ts';

test('a freeze during opening stops the attempt before it announces a wallet', async () => {
  const { app, connection } = await handedOver();
  const page = Object.assign(new EventTarget(), {
    document: Object.assign(new EventTarget(), { visibilityState: 'hidden' }),
  });
  let announcements = 0;
  page.addEventListener('aiwallet:announce', () => { announcements++; });
  app.plays = { [LOCAL_PORTS[0]]: 'stall' };
  connection.watch(page as unknown as Window);
  const first = connection.connect();
  await app.socketCount(1);
  page.document.dispatchEvent(new Event('freeze'));
  assert.equal(app.socket.closed, true);
  await first;
  assert.deepEqual([app.socket.closed, announcements], [true, 0]);
  app.plays = { [LOCAL_PORTS[0]]: 'greet' };
  page.document.dispatchEvent(new Event('resume'));
  assert.equal(await connection.connect(), connection.provider);
  assert.equal(announcements, 1);
});

test('resume starts a new connection even before the cancelled attempt settles', async () => {
  const { app, connection } = await handedOver();
  const page = Object.assign(new EventTarget(), {
    document: Object.assign(new EventTarget(), { visibilityState: 'hidden' }),
  });
  app.plays = { [LOCAL_PORTS[0]]: 'stall' };
  connection.watch(page as unknown as Window);
  const abandoned = connection.connect();
  await app.socketCount(1);
  page.document.dispatchEvent(new Event('freeze'));
  const duringFreeze = connection.connect();
  assert.equal(app.socket.closed, true);
  app.plays = { [LOCAL_PORTS[0]]: 'greet' };
  page.document.dispatchEvent(new Event('resume'));
  const resumed = connection.connect();
  assert.equal(await abandoned, null);
  assert.equal(await duringFreeze, null);
  assert.equal(await resumed, connection.provider);
  assert.equal(app.sockets.length, 2);
  assert.equal(app.socket.closed, false);
});
