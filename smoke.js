import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Histogram, Trend } from 'k6/metrics';
import { apiUrl } from './helpers/config.js';
import { loadRooms, firstRoomId } from './helpers/data.js';

const DurationMetric = Histogram || Trend;
const roomsListTotal = new Counter('smoke_rooms_list_total');
const roomsListDuration = new DurationMetric('smoke_rooms_list_duration_ms');
const metricsChecksTotal = new Counter('smoke_metrics_checks_total');

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  const rooms = loadRooms();
  return { roomId: firstRoomId(rooms) };
}

export default function (data) {
  const metricsRes = http.get(apiUrl('/metrics'));
  metricsChecksTotal.add(1);
  check(metricsRes, {
    'metrics endpoint is available': (r) => r.status === 200,
    'metrics body is not empty': (r) => r.body && r.body.length > 0,
  });

  const roomsRes = http.get(apiUrl('/rooms'));
  roomsListTotal.add(1);
  roomsListDuration.add(roomsRes.timings.duration);
  check(roomsRes, {
    'rooms status is 200': (r) => r.status === 200,
    'rooms response time < 1000ms': (r) => r.timings.duration < 1000,
    'rooms body is not empty': (r) => r.body && r.body.length > 2,
  });

  if (data.roomId) {
    const detailsRes = http.get(apiUrl(`/rooms/${data.roomId}`));
    check(detailsRes, {
      'room details status is 200': (r) => r.status === 200,
      'room details body is not empty': (r) => r.body && r.body.length > 2,
    });
  }

  sleep(1);
}
