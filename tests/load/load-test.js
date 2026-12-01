
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.K6_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN = __ENV.K6_AUTH_TOKEN;

if (!BASE_URL) {
  throw new Error('K6_API_BASE_URL is missing.');
}

if (!TOKEN) {
  throw new Error('K6_AUTH_TOKEN is missing.');
}

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
};

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: 'application/json',
};

function get(path, name) {
  const response = http.get(`${BASE_URL}${path}`, {
    headers,
    tags: { name },
  });

  check(response, {
    [`${name} returns HTTP 200`]: (r) => r.status === 200,
  });

  return response;
}

export default function () {
  // Personalised feed (authenticated).
  get('/stories/for-you?limit=20', 'GET /stories/for-you');
  sleep(1);

  // Published stories.
  get('/stories?limit=20', 'GET /stories');
  sleep(1);

  // Articles.
  get('/articles?limit=20', 'GET /articles');
  sleep(1);

  // Random articles.
  get('/articles/random?limit=5', 'GET /articles/random');
  sleep(1);

  // Explore topics.
  get('/tags', 'GET /tags');
  sleep(1);
}
