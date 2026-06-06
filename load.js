import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Histogram, Trend } from 'k6/metrics';
import { apiUrl } from './helpers/config.js';
import { authenticatedGet } from './helpers/auth.js';
import { loadRooms, firstRoomId, searchQuery } from './helpers/data.js';

const DurationMetric = Histogram || Trend;
const roomSearchesTotal = new Counter('room_searches_total');
const roomSearchDuration = new DurationMetric('room_search_duration_ms');
const roomDetailsTotal = new Counter('room_details_total');
const myBookingsTotal = new Counter('my_bookings_total');

export const options = {
  noCookiesReset: true,
  stages: [
    { duration: '1m', target: 50 },
    { duration: '5m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    room_search_duration_ms: ['p(95)<500'],
  },
};

export function setup() {
  const rooms = loadRooms();
  return { roomId: firstRoomId(rooms) };
}

export default function (data) {
  const roomsRes = http.get(apiUrl('/rooms'));
  check(roomsRes, {
    'rooms list status is 200': (r) => r.status === 200,
    'rooms list response time < 1000ms': (r) => r.timings.duration < 1000,
    'rooms list body is not empty': (r) => r.body && r.body.length > 2,
  });

  const searchRes = http.get(apiUrl(searchQuery()));
  roomSearchesTotal.add(1);
  roomSearchDuration.add(searchRes.timings.duration);
  check(searchRes, {
    'room search status is 200': (r) => r.status === 200,
    'room search response time < 500ms': (r) => r.timings.duration < 500,
    'room search body is not empty': (r) => r.body && r.body.length > 2,
  });

  if (data.roomId) {
    const detailsRes = http.get(apiUrl(`/rooms/${data.roomId}`));
    roomDetailsTotal.add(1);
    check(detailsRes, {
      'room details status is 200': (r) => r.status === 200,
      'room details response time < 1000ms': (r) => r.timings.duration < 1000,
      'room details body is not empty': (r) => r.body && r.body.length > 2,
    });
  }

  const myBookingsRes = authenticatedGet('/bookings/my');
  myBookingsTotal.add(1);
  check(myBookingsRes, {
    'my bookings status is 200': (r) => r.status === 200,
    'my bookings response time < 700ms': (r) => r.timings.duration < 700,
    'my bookings body is an array': (r) => r.body && r.body.trim().startsWith('['),
  });

  sleep(Math.random() * 2 + 1);
}
