# Campus Booking k6 Load Tests

This folder contains k6 scenarios for validating Campus Booking NFR/SLO targets under load.

## Real API Endpoints Used

The scripts use routes found in the ASP.NET Core controllers:

| Area | Endpoint | Auth |
| --- | --- | --- |
| Metrics / availability | `GET /metrics` | Public |
| Login | `POST /auth/login` | Public, creates HttpOnly cookie |
| Current user | `GET /auth/me` | Cookie auth |
| Rooms list | `GET /rooms` | Public |
| Room details | `GET /rooms/{id}` | Public |
| Room search | `GET /rooms/search?date=...&start=...&end=...&capacity=...&building=...` | Public |
| Booking creation | `POST /bookings` | Cookie auth |
| My bookings | `GET /bookings/my` | Cookie auth |
| Booking cancellation | `DELETE /bookings/{id}` | Cookie auth |

There is no dedicated `/health` endpoint in the current backend. Smoke test uses `/metrics` and `/rooms` as service availability checks.

## Install k6

macOS:

```bash
brew install k6
```

Windows:

```powershell
winget install k6
```

Linux:

```bash
sudo gpg -k
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt update
sudo apt install k6
```

## Start PostgreSQL

The current project uses the existing Docker PostgreSQL database on port `55439`, not the default `5432`.

```bash
docker run -d \
  --name campus_booking_pg_weird \
  -e POSTGRES_DB=campus_booking_weird \
  -e POSTGRES_USER=campus_weird_user \
  -e POSTGRES_PASSWORD='C4mpuS_We!rd_7781' \
  -p 55439:5432 \
  postgres:16
```

If the container already exists:

```bash
docker start campus_booking_pg_weird
```

## Start Backend

The project launch profile uses `http://localhost:55440`. The assignment examples use `http://localhost:5000`, but for this repository use `BASE_URL=http://localhost:55440` unless you explicitly run the API on another port.

```bash
cd backend
dotnet restore
dotnet ef database update --project CampusBooking.Infrastructure --startup-project CampusBooking.Api
CAMPUS_SUPERADMIN_EMAIL=admin@karazin.ua \
CAMPUS_SUPERADMIN_PASSWORD='Admin123!' \
CAMPUS_SUPERADMIN_FULL_NAME='Karazin Super Admin' \
CAMPUS_ALLOWED_EMAIL_DOMAINS='karazin.ua,student.karazin.ua,univer.kharkov.ua,campus.local' \
dotnet run --project CampusBooking.Api --no-launch-profile -- --urls http://localhost:55440
```

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:5000` | Backend base URL. Use `http://localhost:55440` for this project. |
| `TEST_EMAIL` | `student@karazin.ua` | Seeded student account for cookie auth. |
| `TEST_PASSWORD` | `Student123!` | Seeded student password. |

Seeded users:

| Role | Email | Password |
| --- | --- | --- |
| SuperAdmin | `admin@karazin.ua` | `Admin123!` |
| Student | `student@karazin.ua` | `Student123!` |
| Teacher | `teacher@karazin.ua` | `Teacher123!` |

## Run Scenarios

Smoke:

```bash
k6 run -e BASE_URL=http://localhost:55440 load-tests/smoke.js
```

Load:

```bash
k6 run \
  -e BASE_URL=http://localhost:55440 \
  -e TEST_EMAIL=student@karazin.ua \
  -e TEST_PASSWORD='Student123!' \
  load-tests/load.js
```

Stress:

```bash
k6 run \
  -e BASE_URL=http://localhost:55440 \
  -e TEST_EMAIL=student@karazin.ua \
  -e TEST_PASSWORD='Student123!' \
  load-tests/stress.js
```

Spike:

```bash
k6 run -e BASE_URL=http://localhost:55440 load-tests/spike.js
```

Assignment-compatible commands if you run backend on port `5000`:

```bash
k6 run -e BASE_URL=http://localhost:5000 load-tests/smoke.js
k6 run -e BASE_URL=http://localhost:5000 load-tests/load.js
k6 run -e BASE_URL=http://localhost:5000 load-tests/stress.js
k6 run -e BASE_URL=http://localhost:5000 load-tests/spike.js
```

## Scenario Matrix

| Scenario | Profile | Main endpoints | NFR/SLO |
| --- | --- | --- | --- |
| SCN-01 Smoke | `1 VU`, `30s` | `/metrics`, `/rooms`, `/rooms/{id}` | NFR-03 rooms list, NFR-06 availability |
| SCN-02 Load | `0 -> 50 VUs`, sustain, ramp-down | `/rooms`, `/rooms/search`, `/rooms/{id}`, `/bookings/my` | NFR-04 search p95 <= 500ms, NFR-07 reliability |
| SCN-03 Stress | `0 -> 50 -> 150 -> 300 -> 0 VUs` | `/rooms/search`, `/bookings/my`, `/bookings` | NFR-07 booking reliability, NFR-08 conflict protection, NFR-04 search latency |
| SCN-04 Spike | sudden `5 -> 200 -> 5 VUs` | `/rooms`, `/rooms/search`, `/rooms/{id}` | NFR-03 rooms list, NFR-04 search, spike recovery |

## How To Read k6 Results

Important k6 output fields:

| Metric | Meaning | How to use in report |
| --- | --- | --- |
| `http_req_duration` | Total request latency | Compare p95 with SLO latency targets. |
| `http_req_failed` | Failed HTTP request rate | Compare with error rate SLO, usually `< 1%` for load and `< 5%` for stress/spike. |
| `checks` | Functional assertion pass rate | Should stay above threshold. |
| `iterations` | Completed virtual user flows | Useful for describing throughput. |
| `vus` / `vus_max` | Active and maximum virtual users | Confirms scenario profile was reached. |
| Custom counters | Business action counts | Use for searches, booking attempts, and conflicts. |
| Custom histograms | Business action latency | Use for search and booking p95 latency. |

Stress degradation point:

```text
Consider degradation found when p95 latency > 1000ms or error rate > 5%.
```

## Export Results For Report

Save raw summaries:

```bash
k6 run -e BASE_URL=http://localhost:55440 --summary-export smoke-summary.json load-tests/smoke.js
k6 run -e BASE_URL=http://localhost:55440 --summary-export load-summary.json load-tests/load.js
k6 run -e BASE_URL=http://localhost:55440 --summary-export stress-summary.json load-tests/stress.js
k6 run -e BASE_URL=http://localhost:55440 --summary-export spike-summary.json load-tests/spike.js
```

Copy these into the Confluence report:

- scenario name and objective;
- VU profile;
- thresholds;
- `http_req_duration` p95;
- `http_req_failed` rate;
- `checks` rate;
- custom metric values;
- screenshots or pasted terminal output;
- bottleneck notes and final pass/fail status.

Use `load-tests/report-template.md` as the structure for RES-01...RES-04 and bottleneck analysis.

