import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { handler } from './sync-registration.mjs';

const originalFetch = globalThis.fetch;
const originalEnvironment = { ...process.env };

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'GOOGLE_APPS_SCRIPT_URL',
    'GOOGLE_APPS_SCRIPT_SHARED_SECRET',
  ]) {
    if (originalEnvironment[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnvironment[key];
  }
});

function event(method, authorization = undefined) {
  return {
    httpMethod: method,
    headers: authorization ? { authorization } : {},
    body: JSON.stringify({ studentId: 'attacker-controlled' }),
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('rejects unsupported methods and unauthenticated callers', async () => {
  const methodResponse = await handler(event('GET'));
  assert.equal(methodResponse.statusCode, 405);

  const authResponse = await handler(event('POST'));
  assert.equal(authResponse.statusCode, 401);
});

test('reports pending when the Google integration is not configured', async () => {
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'public-test-key';
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.GOOGLE_APPS_SCRIPT_URL;
  delete process.env.GOOGLE_APPS_SCRIPT_SHARED_SECRET;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), 'https://project.supabase.co/auth/v1/user');
    return jsonResponse({ id: 'auth-user-1' });
  };

  const response = await handler(event('POST', 'Bearer test-user-token'));
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), {
    status: 'pending',
    message: 'Google Sheets connection pending: server sync credentials are not configured.',
  });
});

test('derives the registration row from the authenticated profile and confirms the write', async () => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_ANON_KEY: 'public-test-key',
    SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key',
    GOOGLE_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec',
    GOOGLE_APPS_SCRIPT_SHARED_SECRET: 'server-only-shared-test-key',
  });
  const requests = [];
  globalThis.fetch = async (url, options = {}) => {
    const requestUrl = String(url);
    requests.push({ url: requestUrl, options });
    if (requestUrl.endsWith('/auth/v1/user')) return jsonResponse({ id: 'auth-user-1' });
    if (requestUrl.includes('/rest/v1/profiles?')) {
      return jsonResponse([{
        student_id: 'EBT-2026-000001',
        created_at: '2026-12-19T00:00:00Z',
        full_name: 'Student Example',
        guardian_name: 'Guardian Example',
        mobile_verified: 'Not verified',
        education_level: 'ITI',
        category: 'General',
        course_class_trade: 'Mechanic Diesel',
        year_semester: 'Year 1',
        district: 'Hyderabad',
        mandal: 'Secunderabad',
        institution_name: 'Example Institute',
        institution_type: 'ITI',
        medium: 'Telugu',
        guardian_consent: false,
        account_status: 'active',
        photo_reference_id: null,
      }]);
    }
    if (requestUrl.startsWith('https://script.google.com/')) return jsonResponse({ ok: true, action: 'inserted' });
    if (requestUrl.includes('/rest/v1/profiles?id=eq.')) return new Response(null, { status: 204 });
    throw new Error(`Unexpected fetch: ${requestUrl}`);
  };

  const response = await handler(event('POST', 'Bearer test-user-token'));
  const result = JSON.parse(response.body);
  assert.equal(response.statusCode, 200);
  assert.equal(result.status, 'synced');

  const sheetRequest = requests.find((request) => request.url.startsWith('https://script.google.com/'));
  assert.ok(sheetRequest);
  const sent = JSON.parse(sheetRequest.options.body);
  assert.equal(sent.tab, 'Student_Registration');
  assert.equal(sent.data.Student_ID, 'EBT-2026-000001');
  assert.equal(sent.data.Mobile_Verified, 'Not verified');
  assert.equal(sent.data.Photo_Reference_ID, '');
  assert.equal(Object.hasOwn(sent.data, 'password'), false);
  assert.equal(Object.hasOwn(sent.data, 'studentId'), false);
  assert.equal(JSON.parse(event('POST').body).studentId, 'attacker-controlled');
});
