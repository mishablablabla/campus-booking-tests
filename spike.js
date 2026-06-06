import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Histogram, Trend } from 'k6/metrics';
import { apiUrl } from './helpers/config.js';
import { loadRooms, firstRoomId, searchQuery } from './helpers/data.js';

const DurationMetric = Histogram || Trend;
const spikeRoomsListTotal = new Counter('spike_rooms_list_total');
const spikeRoomSearchesTotal = new Counter('spike_room_searches_total');
const spikeRoomSearchDuration = new DurationMetric('spike_room_search_duration_ms');
const spikeDetailsDuration = new DurationMetric('spike_room_details_duration_ms');

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 200 },
    { duration: '10s', target: 5 },
    { duration: '30s', target: 5 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1500'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
    spike_room_search_duration_ms: ['p(95)<1500'],
  },
};

export function setup() {
  const rooms = loadRooms();
  return { roomId: firstRoomId(rooms) };
}

export default function (data) {
  const roomsRes = http.get(apiUrl('/rooms'));
  spikeRoomsListTotal.add(1);
  check(roomsRes, {
    'spike rooms list status is 200': (r) => r.status === 200,
    'spike rooms list response time < 1500ms': (r) => r.timings.duration < 1500,
    'spike rooms list body is not empty': (r) => r.body && r.body.length > 2,
  });

  const searchRes = http.get(apiUrl(searchQuery()));
  spikeRoomSearchesTotal.add(1);
  spikeRoomSearchDuration.add(searchRes.timings.duration);
  check(searchRes, {
    'spike room search status is 200': (r) => r.status === 200,
    'spike room search response time < 1500ms': (r) => r.timings.duration < 1500,
    'spike room search body is not empty': (r) => r.body && r.body.length > 2,
  });

  if (data.roomId) {
    const detailsRes = http.get(apiUrl(`/rooms/${data.roomId}`));
    spikeDetailsDuration.add(detailsRes.timings.duration);
    check(detailsRes, {
      'spike room details status is 200': (r) => r.status === 200,
      'spike room details response time < 1500ms': (r) => r.timings.duration < 1500,
      'spike room details body is not empty': (r) => r.body && r.body.length > 2,
    });
  }

  sleep(Math.random() + 0.5);
}
