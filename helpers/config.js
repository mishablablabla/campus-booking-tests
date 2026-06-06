export const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';
export const TEST_EMAIL = __ENV.TEST_EMAIL || 'student@karazin.ua';
export const TEST_PASSWORD = __ENV.TEST_PASSWORD || 'Student123!';

export const JSON_HEADERS = {
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
};

export function apiUrl(path) {
  return `${BASE_URL}${path}`;
}

