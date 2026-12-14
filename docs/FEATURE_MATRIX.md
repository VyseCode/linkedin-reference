# ProfBridge — Feature Matrix

Fictional brand **ProfBridge**, inspired by LinkedIn web. Every row is a contract:
`Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier`.
Status: ✅ verified in browser/smoke · ◐ partial · ☐ deferred (with reason).

## Core workflows (Tier 0)

| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier | Status |
|---|---------|-------|----------|----------|----|------------|------|--------|
| 1 | Register | Guest | Join form → 201 + httpOnly cookie → feed | POST /api/auth/register | /join | dup email 409, weak pw 400, unknown field 400 | 0 | ✅ |
| 2 | Login / logout | Member | Sign in → cookie; sign out clears | POST /api/auth/login, /logout | /login, nav menu | wrong pw 401, reuse after logout 401 | 0 | ✅ |
| 3 | Session boot | Any | GET /me returns {user:null} 200 when logged out | GET /api/auth/me | SessionProvider | tampered token → null | 0 | ✅ |
| 4 | Feed | Member | Cursor-paginated posts, newest first | GET /api/posts?cursor&limit | Home center column | limit clamp 100, cursor walk no dupes | 0 | ✅ |
| 5 | Create post | Member | Composer modal: text + simulated media/poll/article + visibility | POST /api/posts | Composer | empty 400, >3000 chars 400 | 0 | ✅ |
| 6 | Reactions | Member | Like/Celebrate/Support/Love/Insightful toggle + switch | POST /api/posts/:id/reactions | PostCard action bar | toggle off decrements, switch moves count | 0 | ✅ |
| 7 | Comments + replies | Member | Comment, reply (parentId), like comment, delete own | POST/GET /api/posts/:id/comments, POST /api/comments/:id/like, DELETE /api/comments/:id | PostCard comment thread | delete others' → 404 | 0 | ✅ |
| 8 | Repost | Member | Repost original post; toggle off removes | POST /api/posts/:id/repost | PostCard | repost of repost 400 | 0 | ✅ |
| 9 | Delete post | Author | Own post (or own repost) deletable | DELETE /api/posts/:id | Post menu | others' post → 404 (hiding) | 0 | ✅ |
| 10 | Profile view | Any | Header, about, experience, education, skills, activity | GET /api/profile/:id | /profile/:id | missing → 404 | 0 | ✅ |
| 11 | Edit profile | Owner | Headline/about/location/hues/open-to-work/experience/education/skills | PATCH /api/profile/me | EditProfileModal | empty PATCH 400, locked fields 400 | 0 | ✅ |
| 12 | Connections | Member | Send invite, accept/decline, withdraw, remove | /api/connections* | /mynetwork, profile buttons | self-invite 400, dup 409, reverse-pending auto-accepts | 0 | ✅ |
| 13 | Network page | Member | Incoming/outgoing/connections + 2nd-degree suggestions | GET /api/connections | /mynetwork | empty states | 0 | ✅ |
| 14 | Messaging | Member | 1:1 conversations, send, read receipts, unread counts | /api/conversations* | /messaging, /messaging/:id | non-participant 404 | 0 | ✅ |
| 15 | Notifications | Member | List, unread count, mark one/all read, deep links | /api/notifications* | /notifications, nav badge | other user's id → 404 | 0 | ✅ |
| 16 | Jobs browse | Member | Filter by q/workplace/type, cursor pagination | GET /api/jobs | /jobs | clamp, empty state | 0 | ✅ |
| 17 | Job detail + apply | Member | Detail panel, simulated apply with cover note | GET /api/jobs/:id, POST /api/jobs/:id/apply | /jobs detail + modal | duplicate apply 409 | 0 | ✅ |
| 18 | Saved jobs + applications | Member | Save/unsave, list saved, list applied | POST /api/jobs/:id/save, GET /api/jobs/applications | /jobs tabs | — | 0 | ✅ |
| 19 | Companies | Any | List, detail page with jobs, follow/unfollow | /api/companies* | /companies, /companies/:slug | missing slug 404 | 0 | ✅ |
| 20 | Search | Any | People/companies/jobs/posts with tabs, escapeRegex | GET /api/search | /search, top-nav search | q<2 → 400, `.*` safe | 0 | ✅ |

## Secondary features (Tier 1)

| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier | Status |
|---|---------|-------|----------|----------|----|------------|------|--------|
| 21 | Post detail page | Any | Single post with comments open | GET /api/posts/:id | /post/:id | view recorded once/day/person | 1 | ✅ |
| 22 | Post views | Member | Viewing others' posts increments viewCount (deduped daily) | PostView collection | PostCard eye count, analytics | own views excluded | 1 | ✅ |
| 23 | Followers count | Any | Accepted incoming connections = followers | Connection counts | Profile header, left card | — | 1 | ✅ |
| 24 | Company followers | Member | Follow toggles denormalized followerCount | CompanyFollow | Company pages/cards | toggle idempotent | 1 | ✅ |
| 25 | Job match score | Member | Skill-overlap % on every job card/detail | computeJobMatch | /jobs, /search | no skills → base score | 1 | ✅ |
| 26 | Profile strength | Owner | Server-computed completeness score + missing list | computeProfileStrength | Profile header card | recomputed every read | 1 | ✅ |
| 27 | Skill endorsements | Member | Endorse/unendorse others' skills with counts | POST /api/profile/:id/endorse | Profile skills section | self-endorse 400, unknown skill 400 | 1 | ✅ |
| 28 | Open-to-work | Owner | Toggle shows #OpenToWork badge on profile/posts/avatars | PATCH profile.openToWork | Profile, PostCard, Avatar | — | 1 | ✅ |
| 29 | Job alerts | Member | Top skill-matched unapplied jobs (score ≥ 60) | GET /api/jobs/alerts | /jobs "Job alerts for you" tab | empty state guidance | 1 | ✅ |
| 30 | Creator analytics | Owner | Totals + 14-day views chart + top posts | GET /api/analytics/me | /analytics | zero-posts empty state | 1 | ✅ |
| 31 | Premium page | Any | Simulated plans, trial start confirmation | client-only (simulated) | /premium | labeled simulated | 1 | ✅ |
| 32 | Left rail profile card | Member | Avatar, headline, connection/follower counts, saved items | GET /api/profile/:id | Home left column | skeleton while loading | 1 | ✅ |
| 33 | News panel | Any | Curated fictional headlines | static content | Home left column | — | 1 | ✅ |
| 34 | Add-to-feed suggestions | Member | Top suggestions with one-click connect | GET /api/connections | Home right column | hides when empty | 1 | ✅ |
| 35 | Toasts | Member | Success/error feedback for mutations | ToastProvider | Global | aria-live polite | 1 | ✅ |
| 36 | Loading/empty/error states | Any | Skeletons mirror geometry; honest empty states | — | All views | retry buttons | 1 | ✅ |

## Settings / discover / search surfaces (Tier 2)

| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier | Status |
|---|---------|-------|----------|----------|----|------------|------|--------|
| 37 | Discover companies | Any | Sorted by followers, job counts | GET /api/companies | /companies | — | 2 | ✅ |
| 38 | Discover people | Member | 2nd-degree + recent suggestions | GET /api/connections | /mynetwork | — | 2 | ✅ |
| 39 | Search tabs | Any | All/People/Companies/Jobs/Posts filters | GET /api/search?type | /search | per-tab empty sections hidden | 2 | ✅ |
| 40 | Saved jobs view | Member | ?view=saved deep link from left rail | GET /api/jobs/applications?kind=saved | /jobs?view=saved | — | 2 | ✅ |
| 41 | Profile analytics teaser | Any | Views/impressions/followers on profile rail | derived counts | Profile right rail | labeled simulated | 2 | ✅ |
| 42 | Demo account shortcuts | Guest | One-click fill on login page | seed data | /login | password documented | 2 | ✅ |

## Platform polish (Tier 3)

| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier | Status |
|---|---------|-------|----------|----------|----|------------|------|--------|
| 43 | Keyboard a11y | Any | Focus rings, Escape closes menus/modals, aria labels | — | Global | reduced-motion respected | 3 | ✅ |
| 44 | Responsive layout | Any | 3-col → stacked; messaging panes switch | — | Global | 375px no h-scroll | 3 | ✅ |
| 45 | Poll/article/gradient media | Member | Simulated media cards in feed + composer | Post.mediaKind | MediaCard | labeled simulated | 3 | ✅ |
| 46 | Polling updates | Member | Messaging polls 8s, nav badge 30s | GET endpoints | Messaging, TopNav | intervals cleaned up | 3 | ✅ |
| 47 | Event seam | System | publish() on mutations (realtime-ready) | lib/events.ts | — | no-op logger today | 3 | ✅ |
| 48 | Idempotent seed | Operator | seedKey upserts; run twice = no-op | scripts/seed.ts | CLI | DB-name guard | 3 | ✅ |

## Creative enhancements (beyond the reference product)

| # | Enhancement | Where | Notes |
|---|-------------|-------|-------|
| C1 | **Profile strength meter** | Profile header (owner) | Server-computed 0–100 score with level (Beginner→All-star) and actionable missing steps; recomputed on every read from real profile fields. |
| C2 | **Skill endorsements with live counts** | Profile skills | Endorse/unendorse toggle backed by an Endorsement collection; counts denormalized onto the skill and reconciled from the collection. |
| C3 | **Job alerts (simulated matching)** | /jobs alerts tab + notifications | Skill-overlap match score (20–100) computed per job; alerts surface unapplied jobs scoring ≥60, ranked. |
| C4 | **Creator analytics** | /analytics | Per-post view tracking deduped per viewer per day; 14-day bar chart, totals, top posts. Seeded history for the demo creator. |
| C5 | **Open-to-work banner** | Profile, posts, avatars, left rail | Toggle in profile edit propagates a #OpenToWork badge everywhere the person appears. |

## Deferred (with reasons)

| Feature | Reason |
|---------|--------|
| Real-time push (WebSocket/SSE) | Polling now; `publish()` event seam + clientMutationId make the swap mechanical. |
| Real media upload | Simulated gradient/poll/article cards per brief; storage adapter seam documented. |
| Email/password reset | No mail service in scope; accounts are demo-seeded. |
| Company page admin (post as company) | Companies are read/follow surfaces in this reference; posting as a company is out of scope. |
| Groups/events | Not in the core LinkedIn loop prioritized here; matrix rows would be added before building. |
