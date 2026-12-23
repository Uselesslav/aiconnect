// Exercise the lifecycle of an Android tab while a connection changes state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handedOver, settledYet } from './playedApp.testing.ts';

test('a storage write failure at socket close still settles the pending chat', async () => {
  const { app, storage, connection } = await handedOver();
  const wallet = (await connection.connect())!;
  const chat = wallet.request('chat', { messages: [] });
  await app.read();
  storage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  const second = wallet.request('chat', { messages: [] });
  await app.read();
  const settled = Promise.all([settledYet(chat), settledYet(second)]);
  app.socket.close();
  assert.deepEqual(await settled, [true, true]);
  await assert.rejects(second, { code: 'wallet_stopped' });
  await assert.rejects(chat, { code: 'wallet_stopped' });
});
