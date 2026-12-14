import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema,
  loginSchema,
  profilePatchSchema,
  createPostSchema,
  reactionSchema,
  createCommentSchema,
  connectionCreateSchema,
  jobApplySchema,
  createMessageSchema,
  endorseSchema,
  searchQuerySchema,
} from "../src/lib/domain/validation";
import { computeProfileStrength } from "../src/lib/domain/profile-strength";
import { computeJobMatch, matchLabel } from "../src/lib/domain/job-match";
import { encodeCursor, decodeCursor, clampLimit, clampPage } from "../src/lib/pagination";
import { escapeRegex, sanitizeQuery } from "../src/lib/search";

describe("validation schemas", () => {
  it("register accepts a valid payload and normalizes email", () => {
    const parsed = registerSchema.parse({
      name: "Test User",
      email: "  TEST@Example.COM ",
      password: "Demo1234!",
    });
    assert.equal(parsed.email, "test@example.com");
  });

  it("register rejects weak passwords", () => {
    assert.throws(() => registerSchema.parse({ name: "T U", email: "a@b.co", password: "short" }));
    assert.throws(() => registerSchema.parse({ name: "T U", email: "a@b.co", password: "onlyletters" }));
    assert.throws(() => registerSchema.parse({ name: "T U", email: "a@b.co", password: "12345678" }));
  });

  it("register rejects unknown fields (strict)", () => {
    assert.throws(() =>
      registerSchema.parse({ name: "T U", email: "a@b.co", password: "Demo1234!", role: "admin" }),
    );
  });

  it("login rejects missing password", () => {
    assert.throws(() => loginSchema.parse({ email: "a@b.co" }));
  });

  it("profile patch rejects empty object and locked identity fields", () => {
    assert.throws(() => profilePatchSchema.parse({}));
    assert.throws(() => profilePatchSchema.parse({ email: "x@y.co" }));
    assert.throws(() => profilePatchSchema.parse({ id: "abc" }));
    assert.throws(() => profilePatchSchema.parse({ seedKey: "x" }));
    const ok = profilePatchSchema.parse({ headline: "New headline" });
    assert.equal(ok.headline, "New headline");
  });

  it("profile patch validates hue range", () => {
    assert.throws(() => profilePatchSchema.parse({ avatarHue: 999 }));
    assert.throws(() => profilePatchSchema.parse({ avatarHue: -1 }));
  });

  it("createPost validates content length and media kind", () => {
    assert.throws(() => createPostSchema.parse({ content: "" }));
    assert.throws(() => createPostSchema.parse({ content: "x".repeat(3001) }));
    assert.throws(() => createPostSchema.parse({ content: "hi", mediaKind: "video" }));
    const ok = createPostSchema.parse({ content: "hello" });
    assert.equal(ok.mediaKind, "none");
    assert.equal(ok.visibility, "public");
  });

  it("reaction schema only allows known types", () => {
    assert.throws(() => reactionSchema.parse({ type: "wow" }));
    assert.equal(reactionSchema.parse({ type: "celebrate" }).type, "celebrate");
  });

  it("comment schema validates parent id format", () => {
    assert.throws(() => createCommentSchema.parse({ content: "hi", parentId: "nope" }));
    assert.equal(createCommentSchema.parse({ content: "hi" }).content, "hi");
  });

  it("connection schema requires a valid target id", () => {
    assert.throws(() => connectionCreateSchema.parse({ targetUserId: "abc" }));
    assert.equal(
      connectionCreateSchema.parse({ targetUserId: "507f1f77bcf86cd799439011" }).targetUserId,
      "507f1f77bcf86cd799439011",
    );
  });

  it("job apply and message schemas enforce limits", () => {
    assert.throws(() => jobApplySchema.parse({ coverNote: "x".repeat(2001) }));
    assert.throws(() => createMessageSchema.parse({ content: "" }));
    assert.throws(() => createMessageSchema.parse({ content: "x".repeat(2001) }));
  });

  it("endorse schema requires a skill name", () => {
    assert.throws(() => endorseSchema.parse({ skillName: "" }));
    assert.equal(endorseSchema.parse({ skillName: "TypeScript" }).skillName, "TypeScript");
  });

  it("search schema enforces min length 2", () => {
    assert.throws(() => searchQuerySchema.parse({ q: "a", type: "all" }));
    assert.equal(searchQuerySchema.parse({ q: "ab", type: "people" }).type, "people");
  });
});

describe("profile strength", () => {
  it("empty profile scores low (Beginner)", () => {
    const s = computeProfileStrength({
      headline: "",
      about: "",
      location: "",
      avatarHue: null,
      bannerHue: null,
      experienceCount: 0,
      educationCount: 0,
      skillsCount: 0,
    });
    assert.equal(s.score, 0);
    assert.equal(s.level, "Beginner");
    assert.ok(s.missing.length >= 8);
  });

  it("complete profile scores 100 (All-star)", () => {
    const s = computeProfileStrength({
      headline: "Engineer at X",
      about: "x".repeat(60),
      location: "Austin, TX",
      avatarHue: 210,
      bannerHue: 200,
      experienceCount: 2,
      educationCount: 1,
      skillsCount: 6,
      hasCurrentExperience: true,
    });
    assert.equal(s.score, 100);
    assert.equal(s.level, "All-star");
    assert.equal(s.missing.length, 0);
  });

  it("partial profile lands in Intermediate/Advanced bands", () => {
    const s = computeProfileStrength({
      headline: "Engineer",
      about: "short",
      location: "Austin",
      avatarHue: 10,
      bannerHue: null,
      experienceCount: 1,
      educationCount: 0,
      skillsCount: 3,
      hasCurrentExperience: false,
    });
    // headline 10 + location 5 + photo 10 + experience 15 + 3 skills 10 = 50
    assert.equal(s.score, 50);
    assert.equal(s.level, "Intermediate");
  });
});

describe("job match", () => {
  it("perfect overlap scores 100", () => {
    assert.equal(computeJobMatch(["TypeScript", "React"], ["typescript", "react"]), 100);
  });

  it("no overlap scores base 20", () => {
    assert.equal(computeJobMatch(["Python"], ["TypeScript", "React"]), 20);
  });

  it("half overlap scores 60", () => {
    assert.equal(computeJobMatch(["TypeScript"], ["TypeScript", "React"]), 60);
  });

  it("empty job skills scores 50", () => {
    assert.equal(computeJobMatch(["TypeScript"], []), 50);
  });

  it("labels map to bands", () => {
    assert.equal(matchLabel(90), "Excellent match");
    assert.equal(matchLabel(70), "Strong match");
    assert.equal(matchLabel(50), "Good match");
    assert.equal(matchLabel(30), "Worth a look");
  });
});

describe("pagination", () => {
  it("cursor round-trips", () => {
    const id = "507f1f77bcf86cd799439011";
    const encoded = encodeCursor(new Date("2026-01-15T10:00:00.000Z"), id);
    const decoded = decodeCursor(encoded);
    assert.equal(decoded?.id, id);
    assert.equal(decoded?.createdAt, "2026-01-15T10:00:00.000Z");
  });

  it("tampered cursors decode to null", () => {
    assert.equal(decodeCursor("not-base64!!!"), null);
    assert.equal(decodeCursor(Buffer.from(JSON.stringify({ createdAt: "x", id: "y" })).toString("base64url")), null);
    assert.equal(decodeCursor(null), null);
    assert.equal(decodeCursor(undefined), null);
  });

  it("clamps limit and page", () => {
    assert.equal(clampLimit(500), 100);
    assert.equal(clampLimit(0), 20);
    assert.equal(clampLimit("abc"), 20);
    assert.equal(clampLimit(5), 5);
    assert.equal(clampPage(999999), 10000);
    assert.equal(clampPage(-3), 1);
  });
});

describe("search safety", () => {
  it("escapes regex metacharacters", () => {
    assert.equal(escapeRegex(".*"), "\\.\\*");
    assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
    assert.equal(escapeRegex("plain"), "plain");
  });

  it("sanitizes and truncates queries", () => {
    assert.equal(sanitizeQuery("  hello  "), "hello");
    assert.equal(sanitizeQuery("x".repeat(200)).length, 100);
    assert.equal(sanitizeQuery(null), "");
  });
});
