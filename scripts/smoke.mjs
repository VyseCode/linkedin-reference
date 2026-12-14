#!/usr/bin/env node
// HTTP smoke matrix for ProfBridge. Run against the production build:
//   BASE_URL=http://127.0.0.1:4018 npm run smoke
const BASE = process.env.BASE_URL || "http://127.0.0.1:4018";
const DEMO_PASSWORD = "Demo1234!";

let passed = 0;
let failed = 0;

function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

class Jar {
  constructor() {
    this.cookies = new Map();
  }
  absorb(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const c of setCookies) {
      const [pair] = c.split(";");
      const idx = pair.indexOf("=");
      if (idx > 0) this.cookies.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  }
  header() {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

async function req(jar, method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(jar && jar.header() ? { Cookie: jar.header() } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  if (jar) jar.absorb(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

function assertNoLeak(name, bodyText) {
  const leaks = ["passwordHash", "JWT_SECRET", "MONGODB_URI"];
  for (const token of leaks) {
    check(`${name}: no ${token} leak`, !bodyText.includes(token));
  }
}

async function main() {
  console.log(`Smoke testing ${BASE}`);

  // Health
  {
    const r = await req(null, "GET", "/api/health");
    check("health 200", r.status === 200 && r.json?.ok === true, `got ${r.status}`);
  }

  // Unauthenticated /me returns 200 {user:null}
  {
    const r = await req(null, "GET", "/api/auth/me");
    check("me unauthenticated 200 user null", r.status === 200 && r.json?.data?.user === null, `got ${r.status}`);
  }

  // Unauthenticated mutations 401
  {
    const r = await req(null, "GET", "/api/posts");
    check("feed unauthenticated 401", r.status === 401, `got ${r.status}`);
    check("error envelope shape", r.json?.ok === false && typeof r.json?.error?.code === "string" && typeof r.json?.error?.message === "string");
  }

  // Register validation failures
  {
    const r = await req(null, "POST", "/api/auth/register", { name: "X Y", email: "bad", password: "short" });
    check("register weak/invalid 400", r.status === 400, `got ${r.status}`);
  }

  // Register a fresh smoke user
  const smokeJar = new Jar();
  const smokeEmail = `smoke-${Date.now()}@profbridge.example.test`;
  let smokeUserId = null;
  {
    const r = await req(smokeJar, "POST", "/api/auth/register", {
      name: "Smoke Tester",
      email: smokeEmail,
      password: DEMO_PASSWORD,
      headline: "QA Engineer",
      location: "Test City",
    });
    check("register 201", r.status === 201 && r.json?.ok === true, `got ${r.status} ${r.text.slice(0, 200)}`);
    smokeUserId = r.json?.data?.user?.id ?? null;
    check("register sets httpOnly cookie", (smokeJar.header() || "").includes("pb_session="));
    assertNoLeak("register", r.text);
  }

  // Duplicate register 409
  {
    const r = await req(null, "POST", "/api/auth/register", { name: "Dup", email: smokeEmail, password: DEMO_PASSWORD });
    check("duplicate register 409", r.status === 409, `got ${r.status}`);
  }

  // Wrong password 401
  {
    const r = await req(null, "POST", "/api/auth/login", { email: smokeEmail, password: "WrongPass1" });
    check("wrong password 401", r.status === 401, `got ${r.status}`);
  }

  // Login as Maya (demo)
  const mayaJar = new Jar();
  let mayaId = null;
  {
    const r = await req(mayaJar, "POST", "/api/auth/login", { email: "maya@profbridge.example.test", password: DEMO_PASSWORD });
    check("maya login 200", r.status === 200 && r.json?.ok === true, `got ${r.status}`);
    mayaId = r.json?.data?.user?.id ?? null;
    assertNoLeak("login", r.text);
  }

  // Login as Alex (demo) — used as connection target / actor
  const alexJar = new Jar();
  let alexId = null;
  {
    const r = await req(alexJar, "POST", "/api/auth/login", { email: "alex@profbridge.example.test", password: DEMO_PASSWORD });
    check("alex login 200", r.status === 200, `got ${r.status}`);
    alexId = r.json?.data?.user?.id ?? null;
  }

  // Profile read + strength
  let mayaStrengthBefore = null;
  {
    const r = await req(mayaJar, "GET", `/api/profile/${mayaId}`);
    check("maya profile 200", r.status === 200 && r.json?.data?.profile?.name === "Maya Chen", `got ${r.status}`);
    mayaStrengthBefore = r.json?.data?.profile?.profileStrength?.score ?? null;
    check("profile strength present", typeof mayaStrengthBefore === "number");
    assertNoLeak("profile", r.text);
  }

  // Edit profile (smoke user): add about + skills + openToWork, strength should rise
  {
    const before = await req(smokeJar, "GET", "/api/profile/me");
    const beforeScore = before.json?.data?.profile?.profileStrength?.score ?? 0;
    const r = await req(smokeJar, "PATCH", "/api/profile/me", {
      about: "Smoke test profile used by the automated verification suite. ".repeat(2),
      skills: ["TypeScript", "Testing", "Automation", "CI/CD", "Quality Assurance"],
      openToWork: true,
      experience: [
        { title: "QA Engineer", company: "TestCo", location: "Test City", startDate: "2024-01-01T00:00:00.000Z", current: true, description: "Automated smoke suites." },
      ],
      education: [{ school: "Test University", degree: "B.S.", field: "Computer Science", startDate: "2020-09-01T00:00:00.000Z", endDate: "2024-05-01T00:00:00.000Z" }],
    });
    check("profile patch 200", r.status === 200, `got ${r.status} ${r.text.slice(0, 200)}`);
    const afterScore = r.json?.data?.profile?.profileStrength?.score ?? 0;
    check("profile strength increased", afterScore > beforeScore, `before=${beforeScore} after=${afterScore}`);
    check("openToWork banner flag set", r.json?.data?.profile?.openToWork === true);
  }

  // Empty PATCH 400, locked field 400
  {
    const r1 = await req(smokeJar, "PATCH", "/api/profile/me", {});
    check("empty patch 400", r1.status === 400, `got ${r1.status}`);
    const r2 = await req(smokeJar, "PATCH", "/api/profile/me", { email: "evil@example.test" });
    check("locked field patch 400", r2.status === 400, `got ${r2.status}`);
  }

  // Feed list + pagination clamp
  let firstPostId = null;
  void firstPostId;
  {
    const r = await req(mayaJar, "GET", "/api/posts?limit=5");
    check("feed 200", r.status === 200 && Array.isArray(r.json?.data?.posts), `got ${r.status}`);
    check("feed page size <= 5", (r.json?.data?.posts?.length ?? 99) <= 5);
    firstPostId = r.json?.data?.posts?.[0]?.id ?? null;
    const cursor = r.json?.data?.nextCursor;
    check("feed nextCursor present", typeof cursor === "string" && cursor.length > 0);
    if (cursor) {
      const r2 = await req(mayaJar, "GET", `/api/posts?limit=5&cursor=${encodeURIComponent(cursor)}`);
      const ids1 = new Set((r.json.data.posts || []).map((p) => p.id));
      const overlap = (r2.json?.data?.posts || []).some((p) => ids1.has(p.id));
      check("cursor page 2 no overlap", r2.status === 200 && !overlap);
    }
    const r3 = await req(mayaJar, "GET", "/api/posts?limit=9999");
    check("limit clamped (<=100 posts)", r3.status === 200 && (r3.json?.data?.posts?.length ?? 999) <= 100);
  }

  // Create post as smoke user
  let smokePostId = null;
  {
    const r = await req(smokeJar, "POST", "/api/posts", {
      content: "Smoke test post from the verification suite. Hello, ProfBridge!",
      mediaKind: "gradient",
      mediaTitle: "Smoke test media",
      mediaHue: 210,
    });
    check("create post 201", r.status === 201 && r.json?.ok === true, `got ${r.status} ${r.text.slice(0, 200)}`);
    smokePostId = r.json?.data?.post?.id ?? null;
  }

  // React + comment as Maya on smoke post
  if (smokePostId) {
    const r = await req(mayaJar, "POST", `/api/posts/${smokePostId}/reactions`, { type: "celebrate" });
    check("react celebrate 200", r.status === 200 && r.json?.data?.post?.celebrateCount >= 1, `got ${r.status}`);
    check("myReaction recorded", r.json?.data?.post?.myReaction === "celebrate");

    const c = await req(mayaJar, "POST", `/api/posts/${smokePostId}/comments`, { content: "Great smoke post!" });
    check("comment 201", c.status === 201 && c.json?.data?.comment?.content === "Great smoke post!", `got ${c.status}`);
    const commentId = c.json?.data?.comment?.id;

    const list = await req(mayaJar, "GET", `/api/posts/${smokePostId}/comments`);
    check("list comments includes new", list.status === 200 && (list.json?.data?.comments || []).some((x) => x.id === commentId));

    if (commentId) {
      const like = await req(smokeJar, "POST", `/api/comments/${commentId}/like`);
      check("comment like toggles", like.status === 200 && like.json?.data?.comment?.likedByMe === true, `got ${like.status}`);
    }

    // Repost toggle
    const rp = await req(mayaJar, "POST", `/api/posts/${smokePostId}/repost`);
    check("repost 200", rp.status === 200 && rp.json?.data?.post?.repostedByMe === true, `got ${rp.status}`);
  }

  // Connection invite: smoke -> alex (new), then alex accepts via network list
  {
    const r = await req(smokeJar, "POST", "/api/connections", { targetUserId: alexId });
    check("send invitation 201", r.status === 201, `got ${r.status} ${r.text.slice(0, 200)}`);

    const net = await req(alexJar, "GET", "/api/connections");
    const incoming = net.json?.data?.incoming || [];
    const inv = incoming.find((i) => i.from?.id === smokeUserId);
    check("alex sees incoming invitation", !!inv, `incoming=${incoming.length}`);
    if (inv) {
      const acc = await req(alexJar, "POST", `/api/connections/${inv.id}/respond`, { action: "accept" });
      check("accept invitation 200", acc.status === 200 && acc.json?.data?.status === "accepted", `got ${acc.status}`);
      const again = await req(alexJar, "POST", `/api/connections/${inv.id}/respond`, { action: "accept" });
      check("double accept 409", again.status === 409, `got ${again.status}`);
    }
  }

  // Endorse: smoke endorses Maya's skill
  {
    const r = await req(smokeJar, "POST", `/api/profile/${mayaId}/endorse`, { skillName: "Product Strategy" });
    check("endorse 200", r.status === 200 && r.json?.data?.endorsed === true, `got ${r.status} ${r.text.slice(0, 200)}`);
    const self = await req(smokeJar, "POST", `/api/profile/${smokeUserId}/endorse`, { skillName: "TypeScript" });
    check("self-endorse 400", self.status === 400, `got ${self.status}`);
  }

  // Jobs: list, detail, apply, duplicate apply 409, save toggle
  let jobId = null;
  {
    const r = await req(mayaJar, "GET", "/api/jobs?limit=5");
    check("jobs list 200", r.status === 200 && (r.json?.data?.jobs?.length ?? 0) > 0, `got ${r.status}`);
    jobId = r.json?.data?.jobs?.[0]?.id ?? null;
    check("job has matchScore", typeof r.json?.data?.jobs?.[0]?.matchScore === "number");
  }
  if (jobId) {
    const d = await req(mayaJar, "GET", `/api/jobs/${jobId}`);
    check("job detail 200", d.status === 200 && d.json?.data?.job?.id === jobId);

    const save = await req(smokeJar, "POST", `/api/jobs/${jobId}/save`);
    check("save job toggles", save.status === 200 && typeof save.json?.data?.saved === "boolean");

    const apply = await req(smokeJar, "POST", `/api/jobs/${jobId}/apply`, { coverNote: "Smoke application" });
    check("apply 201", apply.status === 201, `got ${apply.status} ${apply.text.slice(0, 200)}`);
    const dup = await req(smokeJar, "POST", `/api/jobs/${jobId}/apply`, { coverNote: "again" });
    check("duplicate apply 409", dup.status === 409, `got ${dup.status}`);

    const apps = await req(smokeJar, "GET", "/api/jobs/applications");
    check("applications list includes job", apps.status === 200 && (apps.json?.data?.jobs || []).some((j) => j.id === jobId));
  }

  // Job alerts
  {
    const r = await req(mayaJar, "GET", "/api/jobs/alerts");
    check("job alerts 200", r.status === 200 && Array.isArray(r.json?.data?.jobs), `got ${r.status}`);
  }

  // Companies
  {
    const r = await req(mayaJar, "GET", "/api/companies?limit=5");
    check("companies list 200", r.status === 200 && (r.json?.data?.companies?.length ?? 0) > 0);
    const slug = r.json?.data?.companies?.[0]?.slug;
    if (slug) {
      const d = await req(mayaJar, "GET", `/api/companies/${slug}`);
      check("company detail 200", d.status === 200 && d.json?.data?.company?.slug === slug);
      const f = await req(smokeJar, "POST", `/api/companies/${slug}/follow`);
      check("company follow toggles", f.status === 200 && typeof f.json?.data?.following === "boolean");
    }
  }

  // Messaging: smoke -> maya conversation, send, maya reads
  {
    const conv = await req(smokeJar, "POST", "/api/conversations", { otherUserId: mayaId });
    check("create conversation 201", conv.status === 201, `got ${conv.status}`);
    const convId = conv.json?.data?.conversationId;
    if (convId) {
      const msg = await req(smokeJar, "POST", `/api/conversations/${convId}/messages`, { content: "Hello from the smoke suite!" });
      check("send message 201", msg.status === 201 && msg.json?.data?.message?.content === "Hello from the smoke suite!", `got ${msg.status}`);
      const list = await req(mayaJar, "GET", `/api/conversations/${convId}/messages`);
      check("maya reads messages", list.status === 200 && (list.json?.data?.messages || []).length >= 1);
      const stranger = await req(alexJar, "GET", `/api/conversations/${convId}/messages`);
      check("non-participant 404 (ownership hiding)", stranger.status === 404, `got ${stranger.status}`);
    }
  }

  // Notifications: maya should have unread (endorsement etc.)
  {
    const r = await req(mayaJar, "GET", "/api/notifications?limit=10");
    check("notifications 200", r.status === 200 && Array.isArray(r.json?.data?.notifications), `got ${r.status}`);
    const readAll = await req(mayaJar, "POST", "/api/notifications/read-all");
    check("mark all read 200", readAll.status === 200);
  }

  // Search
  {
    const r = await req(mayaJar, "GET", "/api/search?q=Maya&type=people");
    check("search people 200", r.status === 200 && (r.json?.data?.results?.people?.length ?? 0) >= 0, `got ${r.status}`);
    const rx = await req(mayaJar, "GET", "/api/search?q=.*&type=all");
    check("search regex-injection safe", rx.status === 200, `got ${rx.status}`);
    const short = await req(mayaJar, "GET", "/api/search?q=a&type=all");
    check("search too-short 400", short.status === 400, `got ${short.status}`);
  }

  // Analytics
  {
    const r = await req(mayaJar, "GET", "/api/analytics/me");
    check("analytics 200", r.status === 200 && typeof r.json?.data?.analytics?.totalViews === "number", `got ${r.status}`);
    check("analytics 14-day window", (r.json?.data?.analytics?.viewsByDay?.length ?? 0) === 14);
  }

  // Nonexistent resources 404
  {
    const fakeId = "507f1f77bcf86cd799439011";
    const p = await req(mayaJar, "GET", `/api/profile/${fakeId}`);
    check("missing profile 404", p.status === 404, `got ${p.status}`);
    const j = await req(mayaJar, "GET", `/api/jobs/${fakeId}`);
    check("missing job 404", j.status === 404, `got ${j.status}`);
    const bad = await req(mayaJar, "GET", "/api/profile/not-an-id");
    check("malformed id 404", bad.status === 404, `got ${bad.status}`);
  }

  // Logout then reuse cookie -> 401 on private route
  {
    await req(smokeJar, "POST", "/api/auth/logout");
    const r = await req(smokeJar, "GET", "/api/profile/me");
    check("after logout /profile/me 401", r.status === 401, `got ${r.status}`);
  }

  console.log(`\nSmoke: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Smoke crashed:", err);
  process.exit(1);
});
