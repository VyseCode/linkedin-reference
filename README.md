# ProfBridge — Professional Network (Reference Clone)

**ProfBridge** is an independent reference implementation inspired by LinkedIn web, built for learning. It is **not affiliated with or endorsed by LinkedIn** (or Microsoft). All branding, people, companies, posts and data are fictional; no real logos, artwork or assets are used. Media is simulated with gradient cards.

A full product-level clone: auth, rich profiles, feed with reactions/comments/reposts, connections, companies, jobs, messaging, notifications, search — plus creative enhancements (profile strength, endorsements, job alerts, creator analytics, open-to-work).

## Features

### Auth & profiles
- Register / login / logout with bcryptjs (cost 12) + `jose` JWT in an httpOnly cookie; `GET /api/auth/me` returns `{user:null}` (200) when logged out.
- Profiles: headline, about, location, experience[], education[], skills[], avatar/banner colors (simulated artwork), **open-to-work toggle**, and a **server-computed profile strength** score with level + missing steps.
- Edit profile modal with dynamic experience/education rows; locked identity fields rejected (400).

### Feed
- Composer with text posts + simulated media (gradient card / poll / article preview), visibility (public/connections).
- Reactions: Like, Celebrate, Support, Love, Insightful (toggle + switch, atomic counters).
- Comments with replies, comment likes, delete-own; reposts (toggle); delete own post/repost.
- Cursor pagination (opaque base64 `{createdAt,_id}`), infinite scroll, clamped limits.
- Post views counted once per viewer per day (powers creator analytics).

### Connections & network
- Send / accept / decline / withdraw invitations; reverse-pending auto-accepts; remove connection.
- Network page: incoming, sent, connections, and 2nd-degree + recent suggestions.
- Follower counts derived from accepted incoming connections.

### Companies & jobs
- Company pages (fictional): tagline, industry, size, HQ, followers, open jobs; follow/unfollow.
- Jobs: browse with keyword/workplace/type filters, detail pane, **skill match score**, simulated apply (cover note), saved jobs, applications list.
- **Job alerts**: top unapplied jobs scoring ≥60% skill overlap, ranked.

### Messaging & notifications
- 1:1 conversations: create-or-open, send, read receipts, unread badges; 8s polling.
- Notifications for reactions, comments, reposts, endorsements, connection events, messages, job matches; mark one/all read; nav unread badge (30s polling).

### Search
- Global search across people / companies / jobs / posts with tab filters; `escapeRegex` + length caps; min 2 chars.

### Creative enhancements
1. **Profile strength meter** — computed server-side from completeness (headline, about ≥40 chars, location, photo, banner, experience, current role, education, skills tiers); shown as % + level (Beginner → All-star) with the next missing steps.
2. **Skill endorsements with counts** — endorse/unendorse any skill on another profile; backed by an `Endorsement` collection, counts denormalized onto the skill and reconciled from the collection; endorsement notifications.
3. **Job alerts (simulated matching)** — per-job match score (20–100) from skill overlap; alerts tab surfaces unapplied matches ≥60%, ranked by score.
4. **Creator analytics** — totals (views/reactions/comments/reposts/followers), 14-day views bar chart, top posts; views deduped per viewer per day, own views excluded.
5. **Open-to-work banner** — toggle propagates a `#OpenToWork` badge to the profile header, post cards, avatars and the left rail card.

## Scalability notes

- **Modular monolith**: thin routes (validate → `requireUser` → service → envelope); services own logic + authorization; repositories are the Mongoose models; UI never touches models.
- **Indexes match queries**: compound `{createdAt:-1,_id:-1}` feed cursors, `{postId,userId}` unique reactions, `{participantKey}` unique conversations, text indexes for search, partial-unique via sparse `seedKey`.
- **Cursor pagination** everywhere feeds/lists grow; server clamps `limit` (1–100) and `page`.
- **Lean + batched hydration**: `.lean()` + projections; authors/companies hydrated with one `$in` query + `Map` (≤5 queries/request).
- **Atomic counters** (`$inc`) for reactions/comments/reposts/views/followers — no read-modify-write.
- **Stateless auth**: JWT cookie; no server-side session memory. Connection cached on `globalThis` (HMR-safe).
- **Ownership-hiding 404s**: non-owners/non-participants get 404, never 403, on private resources.
- **Central error envelope** `{ok:false,error:{code,message,details?}}`; Mongoose 11000 → 409, CastError → 400.
- **Realtime-ready**: mutations `publish()` event-shaped payloads via `lib/events.ts` (logged no-op today); clients poll with `clientMutationId` idempotency keys.
- **Production swaps**: real email/storage/payment adapters behind the same service seams; Mongo → Atlas by changing `MONGODB_URI` only.

## Setup

Prerequisites: Node 20+, local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # set JWT_SECRET (≥32 chars)
npm run seed                 # idempotent; safe to re-run
npm run dev                  # http://127.0.0.1:4018
# or production:
npm run build && npm run start
```

## Environment

| Variable | Required | Example | Purpose |
|----------|----------|---------|---------|
| `PORT` | No (default 4018) | `4018` | Server port (pinned in npm scripts) |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/linkedin_ref` | Mongo connection string (own `<slug>_ref` DB) |
| `JWT_SECRET` | Yes (≥32 chars) | `change-me-...` | HS256 signing secret for session cookie |
| `NODE_ENV` | No | `development` | Runtime mode; seed refuses `production` |

## Demo accounts

All seeded professionals share password **`Demo1234!`** (bcrypt-hashed in DB). Highlighted accounts:

| Email | Name | Role / headline | Try first |
|-------|------|-----------------|-----------|
| `maya@profbridge.example.test` | Maya Chen | Product Lead, Northwind Labs | Feed, analytics (seeded views), profile strength 100% |
| `alex@profbridge.example.test` | Alex Rivera | Senior Engineer, Cascade Cloud | Jobs match scores, messages |
| `priya@profbridge.example.test` | Priya Nair | Data Scientist, Helix Health | Network invitations, notifications |

22 professionals total (see seed output). Login page has one-click demo fills.

## Checks

```bash
npm run lint
npm run typecheck
npm test            # 26 unit tests (validation, strength, matching, pagination, search safety)
npm run build
npm run seed        # record counts
npm run seed        # identical counts — idempotence proof
PORT=4018 npm run start &
npm run smoke       # 71 HTTP checks against the production build
```

Seed counts (fresh DB): users 22 · companies 8 · posts 46 · reactions 287 · comments 94 · connections 75 · companyFollows 26 · jobs 22 · jobApplications 4 · savedJobs 5 · conversations 4 · messages 12 · notifications 7 · endorsements 27 · postViews 235.

## API

Envelope: success `{ok:true,data,meta?}` · failure `{ok:false,error:{code,message,details?}}`.

| Method | Path | Auth | Summary | Errors |
|--------|------|------|---------|--------|
| POST | /api/auth/register | — | Create account, set cookie | 400 validation, 409 dup email |
| POST | /api/auth/login | — | Sign in | 400, 401 bad credentials |
| POST | /api/auth/logout | cookie | Clear cookie | — |
| GET | /api/auth/me | optional | `{user}` or `{user:null}` | — |
| GET | /api/profile/:id | optional | Full profile + strength + connection status | 404 |
| GET/PATCH | /api/profile/me | required | Own profile / update (whitelisted fields) | 400 empty/locked, 401 |
| POST | /api/profile/:id/endorse | required | Toggle skill endorsement | 400 self/unknown skill, 404 |
| GET/POST | /api/posts | required | Feed (cursor) / create post | 400, 401 |
| GET/DELETE | /api/posts/:id | optional/owner | Post detail (+view) / delete | 404 |
| POST | /api/posts/:id/reactions | required | Toggle/switch reaction | 400 bad type, 404 |
| POST | /api/posts/:id/repost | required | Toggle repost | 400 repost-of-repost, 404 |
| GET/POST | /api/posts/:id/comments | optional/required | List / add comment or reply | 400, 404 |
| POST | /api/comments/:id/like | required | Toggle comment like | 404 |
| DELETE | /api/comments/:id | author | Delete comment | 404 |
| GET/POST | /api/connections | required | Network snapshot / send invite | 400 self, 409 dup |
| POST | /api/connections/:id/respond | addressee | Accept/decline | 404, 409 processed |
| POST | /api/connections/:id/withdraw | requester | Withdraw pending invite | 404, 409 |
| DELETE | /api/connections/:id | either party | Remove connection (by user id) | 404 |
| GET | /api/companies | optional | Companies by followers | — |
| GET | /api/companies/:slug | optional | Company detail | 404 |
| POST | /api/companies/:slug/follow | required | Toggle follow | 404 |
| GET | /api/jobs | optional | Jobs with filters + cursor | 400 bad filter |
| GET | /api/jobs/:id | optional | Job detail + match score | 404 |
| POST | /api/jobs/:id/apply | required | Simulated application | 409 duplicate |
| POST | /api/jobs/:id/save | required | Toggle saved job | 404 |
| GET | /api/jobs/alerts | required | Top skill-matched jobs | 401 |
| GET | /api/jobs/applications | required | My applications (`?kind=saved` for saved) | 401 |
| GET/POST | /api/conversations | required | List / open-or-create 1:1 | 400 self, 404 |
| GET/POST | /api/conversations/:id/messages | participant | List (marks read) / send | 404 non-participant |
| GET | /api/notifications | required | List + unread count | 401 |
| POST | /api/notifications/:id/read | owner | Mark one read | 404 |
| POST | /api/notifications/read-all | required | Mark all read | 401 |
| GET | /api/search?q=&type= | optional | People/companies/jobs/posts | 400 q<2 |
| GET | /api/analytics/me | required | Creator analytics | 401 |
| GET | /api/health | — | Liveness + DB ping | 503 DB down |

## Simulation boundary

**Real**: auth (bcrypt + JWT cookie), authorization (ownership-hiding 404s), profiles, feed, reactions/comments/reposts, connections state machine, messaging, notifications, search, pagination, counters, seed.

**Simulated** (labeled in UI): media uploads (gradient/poll/article cards), job applications (no external submission), premium checkout (no payment), post-view analytics, news headlines, profile analytics teaser numbers. Seams: `lib/events.ts#publish` (realtime), media fields on `Post` (swap for object-storage URLs), `applyToJob` service (swap for a real ATS adapter).

## Known limitations

- No realtime push: messaging polls every 8s, nav badge every 30s; the `publish()` seam is ready for SSE/WebSocket.
- No real file uploads, email, password reset, or external job submission — all simulated per the boundary above.
- Companies are read/follow surfaces; there is no "post as company" admin.
- No groups, events, or learning courses (deferred in `docs/FEATURE_MATRIX.md`).
- Search is regex/substring over indexed fields (escaped + capped), not a dedicated search engine.
- Single-node local Mongo assumed; connection pooling is configured (`maxPoolSize: 20`) for Atlas migration.
