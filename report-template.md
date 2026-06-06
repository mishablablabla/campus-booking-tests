# Campus Booking Load Testing Report Template

## 1. SCN-01 Smoke

Objective:

- Verify that the Campus Booking API is available under minimal load.

Profile:

- 1 VU
- 30 seconds

Endpoints:

- `GET /metrics`
- `GET /rooms`
- `GET /rooms/{id}`

Thresholds:

- `http_req_failed < 1%`
- `http_req_duration p95 < 1000ms`
- `checks > 99%`

Related NFR/SLO:

- NFR-03: room list load speed
- NFR-06: service availability

## 2. SCN-02 Load

Objective:

- Verify behavior under expected user load.

Profile:

- 0 -> 50 VUs during 1 minute
- 50 VUs sustained for 5 minutes
- 50 -> 0 VUs during 1 minute

Endpoints:

- `GET /rooms`
- `GET /rooms/search`
- `GET /rooms/{id}`
- `GET /bookings/my`

Thresholds:

- `http_req_duration p95 < 500ms`
- `http_req_failed < 1%`
- `checks > 99%`
- `room_search_duration_ms p95 < 500ms`

Related NFR/SLO:

- NFR-04: search p95 <= 500ms
- NFR-07: reliability of operations

## 3. SCN-03 Stress

Objective:

- Find the system degradation point.

Profile:

- 0 -> 50 VUs during 2 minutes
- 50 -> 150 VUs during 2 minutes
- 150 -> 300 VUs during 2 minutes
- 300 -> 0 VUs during 2 minutes

Endpoints:

- `GET /rooms/search`
- `GET /bookings/my`
- `POST /bookings`

Thresholds:

- `http_req_failed < 5%`
- `checks > 95%`
- `booking_creation_duration_ms p95 < 1500ms`

Degradation rule:

- Degradation point is considered found if p95 latency > 1000ms or error rate > 5%.

Related NFR/SLO:

- NFR-07: booking reliability
- NFR-08: double booking protection
- NFR-04: search latency

## 4. SCN-04 Spike

Objective:

- Verify system reaction to a sudden load spike and recovery after the spike.

Profile:

- 0 -> 5 VUs during 10 seconds
- 5 -> 200 VUs during 10 seconds
- 200 -> 5 VUs during 10 seconds
- 5 VUs sustained for 30 seconds
- 5 -> 0 VUs during 10 seconds

Endpoints:

- `GET /rooms`
- `GET /rooms/search`
- `GET /rooms/{id}`

Thresholds:

- `http_req_duration p95 < 1500ms`
- `http_req_failed < 5%`
- `checks > 95%`

Related NFR/SLO:

- NFR-03: room list load speed
- NFR-04: room search latency
- SLO: latency recovery after spike

## 5. RES-01 Smoke results

Run command:

```bash
k6 run -e BASE_URL=http://localhost:55440 load-tests/smoke.js
```

Result fields to fill:

- Date/time:
- Backend URL:
- VUs reached:
- Iterations:
- `http_req_duration` p95:
- `http_req_failed`:
- `checks`:
- Custom metrics:
- Pass/fail:
- Notes:

Evidence:

- Paste terminal output or attach screenshot.

## 6. RES-02 Load results

Run command:

```bash
k6 run \
  -e BASE_URL=http://localhost:55440 \
  -e TEST_EMAIL=student@karazin.ua \
  -e TEST_PASSWORD='Student123!' \
  load-tests/load.js
```

Result fields to fill:

- Date/time:
- Backend URL:
- VUs reached:
- Iterations:
- `http_req_duration` p95:
- `room_search_duration_ms` p95:
- `http_req_failed`:
- `checks`:
- Custom metrics:
- Pass/fail:
- Notes:

Evidence:

- Paste terminal output or attach screenshot.

## 7. RES-03 Stress results

Run command:

```bash
k6 run \
  -e BASE_URL=http://localhost:55440 \
  -e TEST_EMAIL=student@karazin.ua \
  -e TEST_PASSWORD='Student123!' \
  load-tests/stress.js
```

Result fields to fill:

- Date/time:
- Backend URL:
- Max VUs reached:
- Iterations:
- `http_req_duration` p95:
- `booking_creation_duration_ms` p95:
- `http_req_failed`:
- `checks`:
- `booking_attempts_total`:
- `k6_booking_conflicts_total`:
- Degradation point:
- Pass/fail:
- Notes:

Evidence:

- Paste terminal output or attach screenshot.

## 8. RES-04 Spike results

Run command:

```bash
k6 run -e BASE_URL=http://localhost:55440 load-tests/spike.js
```

Result fields to fill:

- Date/time:
- Backend URL:
- Max VUs reached:
- Iterations:
- `http_req_duration` p95:
- `spike_room_search_duration_ms` p95:
- `http_req_failed`:
- `checks`:
- Recovery notes after spike:
- Pass/fail:
- Notes:

Evidence:

- Paste terminal output or attach screenshot.

## 9. Matrix: Scenarios - NFR - Result

| Scenario | NFR/SLO | Metric | Target | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| SCN-01 Smoke | NFR-03 | `http_req_duration p95` | `< 1000ms` | TBD | TBD |
| SCN-01 Smoke | NFR-06 | `http_req_failed` | `< 1%` | TBD | TBD |
| SCN-02 Load | NFR-04 | `room_search_duration_ms p95` | `< 500ms` | TBD | TBD |
| SCN-02 Load | NFR-07 | `http_req_failed` | `< 1%` | TBD | TBD |
| SCN-03 Stress | NFR-07 | `booking_creation_duration_ms p95` | degradation analysis | TBD | TBD |
| SCN-03 Stress | NFR-08 | `k6_booking_conflicts_total` and accepted conflict statuses | conflicts handled | TBD | TBD |
| SCN-04 Spike | NFR-03 | `http_req_duration p95` | `< 1500ms` | TBD | TBD |
| SCN-04 Spike | NFR-04 | `spike_room_search_duration_ms p95` | `< 1500ms` | TBD | TBD |

## 10. BOT-01 bottleneck analysis

Observed issue:

- TBD

Evidence:

- TBD

Probable cause:

- TBD

Impact:

- TBD

Suggested improvement:

- TBD

## 11. BOT-02 bottleneck analysis

Observed issue:

- TBD

Evidence:

- TBD

Probable cause:

- TBD

Impact:

- TBD

Suggested improvement:

- TBD

## 12. Final conclusion

Summary:

- TBD

NFR/SLO status:

- Passed:
- Partially passed:
- Failed:

Recommended next steps:

- TBD

