import assert from 'node:assert/strict';
import {CoreApiError, createCoreApi} from '../src/core-api.ts';

const expectedUser = {id: 42, name: 'POS Operator', organization_id: 9, site_id: 3};
let receivedUrl = '';
let receivedInit;
const api = createCoreApi(async (url, init) => {
  receivedUrl = url;
  receivedInit = init;
  return Response.json({success: true, user: expectedUser});
});

assert.deepEqual(await api.session(), expectedUser);
assert.equal(receivedUrl, '/api/v1/session');
assert.equal(receivedInit.credentials, 'include');
assert.equal(receivedInit.headers.Accept, 'application/json');

const signedOut = createCoreApi(async () => new Response('', {status: 401}));
assert.equal(await signedOut.session(), null);

const unavailable = createCoreApi(async () => Response.json({message: 'offline'}, {status: 503}));
await assert.rejects(() => unavailable.session(), (error) =>
  error instanceof CoreApiError && error.status === 503,
);

process.stdout.write('core API session contract PASS\n');
