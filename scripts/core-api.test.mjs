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

const expectedProduct = {id: 77, sku: 'ENV-001 / V1', name: 'Vaso demo', uom: 'UN', is_active: true};
const productCalls = [];
const productApi = createCoreApi(async (url, init) => {
  productCalls.push({url, init});
  if (url.endsWith('/products/ENV-001%20%2F%20V1')) {
    return Response.json({success: true, product: expectedProduct});
  }
  return Response.json({success: true, balance: {quantity: 12}});
});

assert.deepEqual(await productApi.productBySku('ENV-001 / V1'), expectedProduct);
assert.equal(productCalls[0].url, '/api/v1/warehouse/products/ENV-001%20%2F%20V1');
assert.equal(productCalls[0].init.credentials, 'include');
assert.deepEqual(await productApi.stockBalance(77), {quantity: 12});
assert.equal(productCalls[1].url, '/api/v1/warehouse/products/77/balance');

const missingProduct = createCoreApi(async () =>
  Response.json({error: 'product_not_found', message: 'No existe'}, {status: 404}),
);
await assert.rejects(() => missingProduct.productBySku('MISSING'), (error) =>
  error instanceof CoreApiError && error.status === 404,
);

process.stdout.write('core API product and stock contracts PASS\n');
