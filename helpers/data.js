import http from 'k6/http';
import { check } from 'k6';
import { apiUrl } from './config.js';

export function tomorrowDate() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

export function futureUtcSlot(hoursFromNow = 48, durationMinutes = 30) {
  const start = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  start.setUTCMinutes(0, 0, 0);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  return {
    startUtc: start.toISOString(),
    endUtc: end.toISOString(),
  };
}

export function searchQuery() {
  return `/rooms/search?date=${tomorrowDate()}&start=10:00:00&end=11:00:00&capacity=10&building=A`;
}

export function loadRooms() {
  const res = http.get(apiUrl('/rooms'));
  check(res, {
    'rooms list status is 200': (r) => r.status === 200,
    'rooms list body is not empty': (r) => r.body && r.body.length > 2,
  });

  if (res.status !== 200) {
    return [];
  }

  try {
    return res.json();
  } catch {
    return [];
  }
}

export function firstRoomId(rooms) {
  return rooms && rooms.length > 0 ? rooms[0].id ?? rooms[0].Id : null;
}

export function stableConflictBookingPayload(roomId) {
  const slot = futureUtcSlot(72, 30);
  return {
    roomId,
    startUtc: slot.startUtc,
    endUtc: slot.endUtc,
    purpose: 'k6 controlled conflict check',
    comment: 'Created by k6 stress scenario. Reuses one stable time slot to avoid uncontrolled data growth.',
  };
}

