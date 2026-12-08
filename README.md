# SwiftParcel Courier Booking & Tracking System
ITUE301 Open-Book Practical Exam, Set A

Stack: React + Vite · Express · MongoDB Atlas + Mongoose · JWT + bcryptjs · node-cache · EventEmitter

## Run steps
```bash
# 1. Backend
cd backend
cp .env.example .env        # fill in MONGO_URI (Atlas) and JWT_SECRET
npm install
npm run seed                # 4 hubs (1 not operational) + agent account agent@swiftparcel.com / agent123
npm start                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev                 # http://localhost:5173
```
Backend offline tests (no database needed): `cd backend && npm test`

## REST endpoints (`/api/v1`)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public (role always `customer`) |
| POST | /auth/login | Public (JWT with id + role, 1h) |
| GET | /hubs | Public (cached 60 s, `X-Cache` header) |
| PATCH | /hubs/:id | Agent (toggles isOperational, clears cache) |
| POST | /parcels | Customer |
| GET | /parcels/my | Customer |
| PATCH | /parcels/:id/cancel | Owner only |
| PATCH | /parcels/:id/status | Agent |

Middleware order in `app.js`: `requestLogger` → `cors` → `express.json()` → routers → 404 handler → error handler.

## Richardson Maturity Model
**Level 2.** The API uses separate resource URLs (/parcels, /hubs) and proper HTTP verbs with meaningful status codes (201, 400, 401, 403, 404, 409).
It does not return hypermedia links (HATEOAS), so it does not reach Level 3.

## Bundle size (Task 2): `npm run build`, measured
| Build | Main JS bundle | Extra chunk |
|---|---|---|
| Before lazy loading (AgentPanel imported normally) | 171.40 kB (gzip 55.82 kB) | none |
| After lazy loading (React.lazy + Suspense) | 172.34 kB (gzip 56.25 kB) | AgentPanel-*.js 0.31 kB |

Note: the main bundle did not shrink because AgentPanel is only a heading and placeholder (about 0.3 kB), which is
less than the small overhead of Suspense and the dynamic-import helper. The benefit of lazy loading is that the panel now
loads only on `/agent` and grows without affecting the main bundle as real agent tools are added.

## Cache timing (Task 5b): FILL IN from your own Postman runs
Call `GET /api/v1/hubs` once (MISS), then twice more within 60 s (HITs). To get 3 MISSes, wait 60 s or `PATCH` a hub between calls.
| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | ___ | ___ |
| 2 | ___ | ___ |
| 3 | ___ | ___ |
| **Average** | ___ | ___ |

Interpretation: _write one sentence, e.g. "HIT responses were about N times faster because they skip the MongoDB round trip."_

## Scaling analysis (Task 5d)
With 3 instances behind a load balancer, node-cache lives in each process's own memory, so each instance has its own copy:
a hub PATCH clears the cache on only one instance, and the other two keep serving stale hubs for up to 60 s, so I would replace it with a shared cache such as Redis.
The in-process EventEmitter only reaches listeners in the same instance, and a pending notification is lost if that instance crashes or restarts,
so I would replace it with a message queue (RabbitMQ, or Redis with BullMQ) that one worker consumes with retries.
Both problems come from keeping state inside a process. Stateless services keep shared state in external stores, so any instance can serve any request.
(JWT auth is already stateless, which is why login works across all 3 instances.)

## Evidence checklist (screenshots for the PDF)
1. MyParcelsPage with badges and the filter
2. Postman POST /parcels returning 201
3. Postman 400 or 409 (e.g. register the same email twice, or book from the closed hub)
4. `npm run build` output showing the AgentPanel chunk, plus DevTools Network (Slow 3G) when opening /agent
5. Postman headers: `X-Cache: MISS` then `HIT`
6. Backend console: `[POST] [/api/v1/parcels] [201] [..ms]` appears before `[NOTIFY] done`
7. Compass/Atlas showing a saved Parcel document
