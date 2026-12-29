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

const mutationCalls = [];
const mutationApi = createCoreApi(async (url, init) => {
  mutationCalls.push({url, init});
  return url.endsWith('/cash/sessions/open')
    ? Response.json({success: true, session_id: 12, status: 'open', expected_amount: 50000}, {status: 201})
    : Response.json({success: true, sale_id: 88, sale_number: 'ENVAX-88', status: 'completed', total_amount: 9000}, {status: 201});
});
assert.deepEqual(await mutationApi.openCashSession(50000, 'cash-open-1'), {session_id: 12, status: 'open', expected_amount: 50000});
assert.deepEqual(await mutationApi.captureCashSale({
  cash_session_id: 12, customer_id: 9, currency: 'COP',
  lines: [{product_id: 77, quantity: 2}],
  payments: [{method: 'cash', amount: 9000}],
}, 'sale-1'), {sale_id: 88, sale_number: 'ENVAX-88', status: 'completed', total_amount: 9000});
assert.equal(mutationCalls[0].url, '/api/v1/cash/sessions/open');
assert.equal(mutationCalls[0].init.headers['Idempotency-Key'], 'cash-open-1');
assert.equal(mutationCalls[0].init.credentials, 'include');
assert.equal(mutationCalls[1].url, '/api/v1/sales');
assert.equal(mutationCalls[1].init.headers['Idempotency-Key'], 'sale-1');
assert.equal(mutationCalls[1].init.body.includes('unit_price'), false);

const priceQuoteApi = createCoreApi(async (url) => {
  assert.equal(url, '/api/v1/pricing/products/ENVAX-LOCAL-VASO-7OZ/quote?quantity=200&currency=COP');
  return Response.json({success: true, sku: 'ENVAX-LOCAL-VASO-7OZ', quantity: 200, unit_price: 195, line_total: 39000, currency: 'COP', minimum_quantity: 200, price_tier_id: 3});
});
assert.equal((await priceQuoteApi.quoteProductPrice('ENVAX-LOCAL-VASO-7OZ', 200)).line_total, 39000);

const customerApi = createCoreApi(async (url) => {
  assert.equal(url, '/api/v1/crm/customers/ENVAX-LOCAL-001');
  return Response.json({success: true, customer: {id: 9, customer_number: 'ENVAX-LOCAL-001', name: 'Fixture'}});
});
assert.deepEqual(await customerApi.customerByNumber('ENVAX-LOCAL-001'), {id: 9, customer_number: 'ENVAX-LOCAL-001', name: 'Fixture'});
