import http from 'k6/http';
import { check } from 'k6';
import { apiUrl, JSON_HEADERS, TEST_EMAIL, TEST_PASSWORD } from './config.js';

let authenticated = false;

export function login(email = TEST_EMAIL, password = TEST_PASSWORD) {
  const res = http.post(apiUrl('/auth/login'), JSON.stringify({ email, password }), JSON_HEADERS);

  check(res, {
    'login status is 200': (r) => r.status === 200,
    'login response has body': (r) => r.body && r.body.length > 0,
  });

  authenticated = res.status === 200;
  return res;
}

export function ensureAuthenticated() {
  if (!authenticated) {
    login();
  }
}

export function authenticatedGet(path, params = {}) {
  ensureAuthenticated();
  return http.get(apiUrl(path), params);
}

export function authenticatedPost(path, body, params = JSON_HEADERS) {
  ensureAuthenticated();
  return http.post(apiUrl(path), JSON.stringify(body), params);
}

export function authenticatedDelete(path, params = {}) {
  ensureAuthenticated();
  return http.del(apiUrl(path), null, params);
}

