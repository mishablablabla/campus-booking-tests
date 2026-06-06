import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Histogram, Trend } from 'k6/metrics';
import { apiUrl, JSON_HEADERS } from './helpers/config.js';
import { authenticatedGet, authenticatedPost } from './helpers/auth.js';
import { loadRooms, firstRoomId, searchQuery, stableConflictBookingPayload } from './helpers/data.js';

const DurationMetric = Histogram || Trend;
const roomSearchesTotal = new Counter('stress_room_searches_total');
const roomSearchDuration = new DurationMetric('stress_room_search_duration_ms');
const bookingAttemptsTotal = new Counter('booking_attempts_total');
const bookingDuration = new DurationMetric('booking_creation_duration_ms');
const bookingConflictsTotal = new Counter('k6_booking_conflicts_total');

http.setResponseCallback(http.expectedStatuses({ min: 200, max: 201 }, 400, 409));

export const options = {
  noCookiesReset: true,
  stages: [
    { duration: '2m', target: 50 },
    { duration: '2m', target: 150 },
    { duration: '2m', target: 300 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
    booking_creation_duration_ms: ['p(95)<1500'],
  },
};

export function setup() {
  const rooms = loadRooms();
  return { roomId: firstRoomId(rooms) };
}

export default function (data) {
  const searchRes = http.get(apiUrl(searchQuery()));
  roomSearchesTotal.add(1);
  roomSearchDuration.add(searchRes.timings.duration);
  check(searchRes, {
    'stress search status is 200': (r) => r.status === 200,
    'stress search body is not empty': (r) => r.body && r.body.length > 2,
  });

  const myBookingsRes = authenticatedGet('/bookings/my');
  check(myBookingsRes, {
    'stress my bookings status is 200': (r) => r.status === 200,
    'stress my bookings handled under load': (r) => r.timings.duration < 1500,
  });

  if (data.roomId) {
    const bookingRes = authenticatedPost('/bookings', stableConflictBookingPayload(data.roomId), JSON_HEADERS);
    bookingAttemptsTotal.add(1);
    bookingDuration.add(bookingRes.timings.duration);
    if (bookingRes.status === 409) {
      bookingConflictsTotal.add(1);
    }

    check(bookingRes, {
      'booking creation or conflict handled': (r) => [200, 201, 400, 409].includes(r.status),
      'booking response time < 1500ms': (r) => r.timings.duration < 1500,
      'booking response body is not empty': (r) => r.body && r.body.length > 0,
    });
  }

  // Degradation point: consider it found when p95 latency exceeds 1000ms or the error rate exceeds 5%.
  sleep(Math.random() * 2 + 1);
}
