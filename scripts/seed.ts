import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// Load .env.local for standalone script runs (Next.js loads it automatically for the app).
for (const file of [".env.local", ".env"]) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

import { connectDB, dbName } from "../src/lib/db";
import { User } from "../src/models/User";
import { Company } from "../src/models/Company";
import { Post } from "../src/models/Post";
import { Reaction } from "../src/models/Reaction";
import { Comment } from "../src/models/Comment";
import { CommentLike } from "../src/models/CommentLike";
import { Connection } from "../src/models/Connection";
import { CompanyFollow } from "../src/models/CompanyFollow";
import { Job } from "../src/models/Job";
import { JobApplication } from "../src/models/JobApplication";
import { SavedJob } from "../src/models/SavedJob";
import { Conversation, participantKey } from "../src/models/Conversation";
import { Message } from "../src/models/Message";
import { Notification } from "../src/models/Notification";
import { Endorsement } from "../src/models/Endorsement";
import { PostView } from "../src/models/PostView";
import { hashPassword } from "../src/lib/auth";
import { Types } from "mongoose";

const DEMO_PASSWORD = "Demo1234!";

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
void pick;
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000 - Math.floor(rand() * 3600_000));

interface PersonSeed {
  key: string;
  name: string;
  email: string;
  headline: string;
  location: string;
  about: string;
  avatarHue: number;
  bannerHue: number;
  openToWork: boolean;
  experience: { title: string; company: string; location: string; start: string; end: string | null; current: boolean; description: string }[];
  education: { school: string; degree: string; field: string; start: string; end: string }[];
  skills: string[];
}

const PEOPLE: PersonSeed[] = [
  {
    key: "maya", name: "Maya Chen", email: "maya@profbridge.example.test",
    headline: "Product Lead at Northwind Labs | Building calm software for busy teams",
    location: "Seattle, WA", about: "Product leader with 9 years shipping collaboration tools. I care about quiet interfaces, honest metrics and teams that write things down. Previously a designer, now I spend my days in customer calls and roadmap reviews. Always happy to talk about onboarding, activation and why your empty states matter more than your hero section.",
    avatarHue: 262, bannerHue: 210, openToWork: false,
    experience: [
      { title: "Product Lead", company: "Northwind Labs", location: "Seattle, WA", start: "2022-03-01", end: null, current: true, description: "Own roadmap for the core workspace product used by 40k teams. Led the redesign of onboarding, lifting week-1 activation by 23%." },
      { title: "Senior Product Designer", company: "Fernway", location: "Remote", start: "2019-06-01", end: "2022-02-01", current: false, description: "Designed the mobile app and design system. Shipped offline sync and collaborative comments." },
    ],
    education: [{ school: "University of Washington", degree: "B.S.", field: "Human-Computer Interaction", start: "2011-09-01", end: "2015-06-01" }],
    skills: ["Product Strategy", "Roadmapping", "User Research", "Design Systems", "Analytics", "Mentoring"],
  },
  {
    key: "alex", name: "Alex Rivera", email: "alex@profbridge.example.test",
    headline: "Senior Software Engineer at Cascade Cloud | TypeScript, distributed systems",
    location: "Austin, TX", about: "Senior engineer focused on reliable, boring-in-a-good-way infrastructure. I build APIs that stay fast at 10x scale and write postmortems people actually read. Open to talking about Postgres tuning, queue design and the lost art of the well-named index.",
    avatarHue: 200, bannerHue: 160, openToWork: true,
    experience: [
      { title: "Senior Software Engineer", company: "Cascade Cloud", location: "Austin, TX", start: "2021-01-15", end: null, current: true, description: "Tech lead for the ingestion pipeline processing 2B events/day. Cut p95 latency 40% with cursor pagination and lean projections." },
      { title: "Software Engineer", company: "Brightstack", location: "Denver, CO", start: "2017-08-01", end: "2020-12-01", current: false, description: "Built billing services and internal tooling. Introduced contract tests across 12 services." },
    ],
    education: [{ school: "University of Texas at Austin", degree: "B.S.", field: "Computer Science", start: "2013-09-01", end: "2017-05-01" }],
    skills: ["TypeScript", "Node.js", "PostgreSQL", "Distributed Systems", "API Design", "System Design"],
  },
  {
    key: "priya", name: "Priya Nair", email: "priya@profbridge.example.test",
    headline: "Data Scientist at Helix Health | ML for care teams",
    location: "Boston, MA", about: "Data scientist working on models that help care teams spend less time on paperwork and more time with patients. I like messy real-world data, careful evaluation and explaining uncertainty without jargon. Mentor for two women-in-data cohorts each year.",
    avatarHue: 320, bannerHue: 280, openToWork: false,
    experience: [
      { title: "Senior Data Scientist", company: "Helix Health", location: "Boston, MA", start: "2020-05-01", end: null, current: true, description: "Lead model for visit-note summarization deployed to 300 clinics. Built evaluation harness that caught a subtle leakage bug before launch." },
      { title: "Data Scientist", company: "Meridian Analytics", location: "Chicago, IL", start: "2017-02-01", end: "2020-04-01", current: false, description: "Forecasting and experimentation for retail clients. Ran 40+ A/B tests." },
    ],
    education: [{ school: "MIT", degree: "M.S.", field: "Statistics", start: "2015-09-01", end: "2017-05-01" }],
    skills: ["Machine Learning", "Python", "Experimentation", "SQL", "Data Visualization", "Mentoring"],
  },
  {
    key: "jordan", name: "Jordan Ellis", email: "jordan@profbridge.example.test",
    headline: "Engineering Manager at Fernway | Growing teams that ship",
    location: "Portland, OR", about: "Engineering manager who believes the best roadmap is a team that trusts each other. I coach leads, unblock platform work and protect focus time like it is a production resource — because it is.",
    avatarHue: 150, bannerHue: 120, openToWork: false,
    experience: [
      { title: "Engineering Manager", company: "Fernway", location: "Portland, OR", start: "2022-07-01", end: null, current: true, description: "Manage two platform teams (14 engineers). Introduced team-level SLOs and a no-meeting Wednesday." },
      { title: "Staff Engineer", company: "Fernway", location: "Remote", start: "2018-03-01", end: "2022-06-01", current: false, description: "Led migration to a modular monolith; reduced deploy time from 40 minutes to 6." },
    ],
    education: [{ school: "Oregon State University", degree: "B.S.", field: "Computer Science", start: "2010-09-01", end: "2014-06-01" }],
    skills: ["Engineering Management", "Team Leadership", "Platform Engineering", "Coaching", "Hiring"],
  },
  {
    key: "sofia", name: "Sofia Marino", email: "sofia@profbridge.example.test",
    headline: "Brand Designer at Studio Lumen | Identity systems for ambitious startups",
    location: "Brooklyn, NY", about: "Brand designer crafting identity systems that survive contact with real products. I work from strategy to shipped guidelines, and I still hand-letter when a brief calls for it.",
    avatarHue: 20, bannerHue: 340, openToWork: true,
    experience: [
      { title: "Brand Designer", company: "Studio Lumen", location: "Brooklyn, NY", start: "2021-09-01", end: null, current: true, description: "Identity systems for 20+ startups across fintech, climate and health. Two rebrands featured in design annuals." },
      { title: "Visual Designer", company: "Harbor Agency", location: "Boston, MA", start: "2018-01-01", end: "2021-08-01", current: false, description: "Campaign and editorial design for consumer brands." },
    ],
    education: [{ school: "Rhode Island School of Design", degree: "B.F.A.", field: "Graphic Design", start: "2014-09-01", end: "2018-05-01" }],
    skills: ["Brand Identity", "Typography", "Design Systems", "Art Direction", "Figma"],
  },
  {
    key: "marcus", name: "Marcus Webb", email: "marcus@profbridge.example.test",
    headline: "Growth Marketing Lead at Brightstack | Lifecycle, PLG, honest funnels",
    location: "Denver, CO", about: "Growth marketer who would rather fix activation than buy more clicks. I run lifecycle programs, pricing experiments and the occasional very serious spreadsheet about onboarding emails.",
    avatarHue: 45, bannerHue: 30, openToWork: false,
    experience: [
      { title: "Growth Marketing Lead", company: "Brightstack", location: "Denver, CO", start: "2020-11-01", end: null, current: true, description: "Own lifecycle and PLG motions. Activation experiments lifted trial-to-paid from 18% to 27%." },
      { title: "Marketing Manager", company: "Northwind Labs", location: "Seattle, WA", start: "2017-05-01", end: "2020-10-01", current: false, description: "Content and email programs; built the first nurture tracks." },
    ],
    education: [{ school: "University of Colorado", degree: "B.A.", field: "Communications", start: "2012-09-01", end: "2016-05-01" }],
    skills: ["Growth Marketing", "Lifecycle Marketing", "Experimentation", "Content Strategy", "Analytics"],
  },
  {
    key: "lena", name: "Lena Hoffmann", email: "lena@profbridge.example.test",
    headline: "UX Researcher at Helix Health | Making care software feel human",
    location: "Berlin, DE", about: "UX researcher studying how clinicians actually work — not how the workflow diagram says they should. Mixed methods, lots of shadowing, and findings that survive the trip from research repo to roadmap.",
    avatarHue: 280, bannerHue: 260, openToWork: false,
    experience: [
      { title: "Senior UX Researcher", company: "Helix Health", location: "Berlin, DE", start: "2021-04-01", end: null, current: true, description: "Lead research for clinician-facing products. Diary studies with 60+ nurses informed a redesign that cut documentation time by a third." },
      { title: "UX Researcher", company: "Fernway", location: "Remote", start: "2018-09-01", end: "2021-03-01", current: false, description: "Continuous discovery program; weekly unmoderated tests and quarterly field studies." },
    ],
    education: [{ school: "TU Berlin", degree: "M.Sc.", field: "Human Factors", start: "2015-10-01", end: "2018-03-01" }],
    skills: ["UX Research", "Mixed Methods", "Usability Testing", "Service Design", "Stakeholder Communication"],
  },
  {
    key: "david", name: "David Okafor", email: "david@profbridge.example.test",
    headline: "DevOps Engineer at Cascade Cloud | Kubernetes, observability, calm on-call",
    location: "Toronto, CA", about: "DevOps engineer making on-call boring (compliment). I automate the toil, instrument everything twice, and believe runbooks are a form of kindness to your future self.",
    avatarHue: 190, bannerHue: 200, openToWork: false,
    experience: [
      { title: "DevOps Engineer", company: "Cascade Cloud", location: "Toronto, CA", start: "2020-02-01", end: null, current: true, description: "Own Kubernetes platform for 40 services. Error budgets adopted org-wide; incident count down 35% YoY." },
      { title: "Systems Administrator", company: "Meridian Analytics", location: "Chicago, IL", start: "2016-06-01", end: "2020-01-01", current: false, description: "Hybrid cloud operations and automation with Ansible." },
    ],
    education: [{ school: "University of Toronto", degree: "B.Sc.", field: "Computer Science", start: "2012-09-01", end: "2016-06-01" }],
    skills: ["Kubernetes", "CI/CD", "Observability", "Terraform", "Incident Management"],
  },
  {
    key: "aisha", name: "Aisha Bello", email: "aisha@profbridge.example.test",
    headline: "Customer Success Manager at Northwind Labs | Retention is a team sport",
    location: "London, UK", about: "Customer success manager partnering with product teams so customers hear good news first. I build health scores that predict churn early and QBRs people actually look forward to.",
    avatarHue: 330, bannerHue: 300, openToWork: true,
    experience: [
      { title: "Customer Success Manager", company: "Northwind Labs", location: "London, UK", start: "2021-06-01", end: null, current: true, description: "Portfolio of 45 enterprise accounts, 96% gross retention. Built the health-score model now used across CS." },
      { title: "Account Manager", company: "Brightstack", location: "London, UK", start: "2018-03-01", end: "2021-05-01", current: false, description: "Mid-market accounts; led expansion playbook that grew book 30%." },
    ],
    education: [{ school: "London School of Economics", degree: "B.Sc.", field: "Business Administration", start: "2014-09-01", end: "2017-06-01" }],
    skills: ["Customer Success", "Account Management", "Retention", "Stakeholder Management", "Forecasting"],
  },
  {
    key: "tom", name: "Tom Becker", email: "tom@profbridge.example.test",
    headline: "Frontend Engineer at Studio Lumen | React, accessibility, design engineering",
    location: "Chicago, IL", about: "Frontend engineer who sweats the last 4px and the first tab stop. I build design systems and accessible component libraries, and I review PRs like someone who will maintain the code — because I will.",
    avatarHue: 120, bannerHue: 140, openToWork: false,
    experience: [
      { title: "Frontend Engineer", company: "Studio Lumen", location: "Chicago, IL", start: "2022-01-01", end: null, current: true, description: "Design engineering for client products. Shipped a component library used by 6 product teams." },
      { title: "UI Engineer", company: "Fernway", location: "Remote", start: "2019-04-01", end: "2021-12-01", current: false, description: "Marketing site and app shell; Core Web Vitals program cut LCP by half." },
    ],
    education: [{ school: "DePaul University", degree: "B.S.", field: "Web Development", start: "2015-09-01", end: "2019-05-01" }],
    skills: ["React", "TypeScript", "Accessibility", "Design Systems", "Performance"],
  },
  {
    key: "nina", name: "Nina Petrova", email: "nina@profbridge.example.test",
    headline: "ML Engineer at Helix Health | Shipping models that stay honest in production",
    location: "San Francisco, CA", about: "ML engineer focused on the unglamorous 90%: data quality, monitoring and graceful degradation. If your model needs a babysitter, I have opinions and dashboards.",
    avatarHue: 300, bannerHue: 320, openToWork: false,
    experience: [
      { title: "ML Engineer", company: "Helix Health", location: "San Francisco, CA", start: "2021-08-01", end: null, current: true, description: "Production ML platform: feature store, drift monitoring and shadow deployments for clinical models." },
      { title: "Data Engineer", company: "Cascade Cloud", location: "Seattle, WA", start: "2018-07-01", end: "2021-07-01", current: false, description: "Streaming pipelines and data contracts for analytics teams." },
    ],
    education: [{ school: "Stanford University", degree: "M.S.", field: "Computer Science (AI)", start: "2016-09-01", end: "2018-06-01" }],
    skills: ["Machine Learning", "MLOps", "Python", "Data Engineering", "Experimentation"],
  },
  {
    key: "sam", name: "Sam Whitfield", email: "sam@profbridge.example.test",
    headline: "Technical Writer at Cascade Cloud | Docs people actually finish",
    location: "Remote (US)", about: "Technical writer turning tribal knowledge into docs engineers actually finish. I own the API reference, quickstarts and the changelog nobody asked for but everybody reads.",
    avatarHue: 90, bannerHue: 80, openToWork: false,
    experience: [
      { title: "Senior Technical Writer", company: "Cascade Cloud", location: "Remote (US)", start: "2020-09-01", end: null, current: true, description: "Docs site serving 2M readers/mo. Quickstart completion up 41% after rewrite program." },
      { title: "Technical Writer", company: "Brightstack", location: "Denver, CO", start: "2017-10-01", end: "2020-08-01", current: false, description: "Product docs and release notes for a B2B SaaS suite." },
    ],
    education: [{ school: "Colorado State University", degree: "B.A.", field: "English", start: "2013-09-01", end: "2017-05-01" }],
    skills: ["Technical Writing", "Documentation", "API Documentation", "Content Strategy"],
  },
  {
    key: "grace", name: "Grace Liu", email: "grace@profbridge.example.test",
    headline: "People Operations Lead at Fernway | Hiring, onboarding, belonging",
    location: "San Jose, CA", about: "People ops lead building hiring and onboarding systems that scale past founder-brain. I care about structured interviews, honest comp bands and first-week experiences that make people stay.",
    avatarHue: 350, bannerHue: 20, openToWork: false,
    experience: [
      { title: "People Operations Lead", company: "Fernway", location: "San Jose, CA", start: "2021-03-01", end: null, current: true, description: "Own hiring ops and onboarding for 300-person org. Time-to-productivity down from 6 weeks to 3." },
      { title: "Recruiter", company: "Northwind Labs", location: "Seattle, WA", start: "2018-02-01", end: "2021-02-01", current: false, description: "Full-cycle recruiting for engineering and product roles." },
    ],
    education: [{ school: "San Jose State University", degree: "B.S.", field: "Psychology", start: "2014-09-01", end: "2018-05-01" }],
    skills: ["Hiring", "Onboarding", "People Operations", "Compensation", "Employer Branding"],
  },
  {
    key: "omar", name: "Omar Haddad", email: "omar@profbridge.example.test",
    headline: "Security Engineer at Meridian Analytics | AppSec without the theater",
    location: "New York, NY", about: "Security engineer practicing AppSec that developers actually adopt: threat modeling in design reviews, paved roads for auth, and findings written like bug reports instead of ransom notes.",
    avatarHue: 230, bannerHue: 240, openToWork: true,
    experience: [
      { title: "Security Engineer", company: "Meridian Analytics", location: "New York, NY", start: "2020-06-01", end: null, current: true, description: "AppSec program: threat modeling, SAST tuning and secure-by-default libraries. Critical findings down 60%." },
      { title: "Software Engineer", company: "Cascade Cloud", location: "Austin, TX", start: "2017-01-01", end: "2020-05-01", current: false, description: "Backend services; led the migration to short-lived credentials." },
    ],
    education: [{ school: "NYU Tandon", degree: "M.S.", field: "Cybersecurity", start: "2015-09-01", end: "2017-05-01" }],
    skills: ["Application Security", "Threat Modeling", "Cloud Security", "Security Reviews", "TypeScript"],
  },
  {
    key: "emma", name: "Emma Sørensen", email: "emma@profbridge.example.test",
    headline: "Product Designer at Northwind Labs | Calm interfaces, measurable outcomes",
    location: "Copenhagen, DK", about: "Product designer working on calm, measurable interfaces. I prototype in code when the question is about behavior, and I measure success in task completion — not compliments.",
    avatarHue: 170, bannerHue: 180, openToWork: false,
    experience: [
      { title: "Product Designer", company: "Northwind Labs", location: "Copenhagen, DK", start: "2021-11-01", end: null, current: true, description: "Design lead for settings and admin surfaces. Reduced support tickets 28% with clearer information architecture." },
      { title: "UX Designer", company: "Studio Lumen", location: "Copenhagen, DK", start: "2018-08-01", end: "2021-10-01", current: false, description: "Client product design across fintech and mobility." },
    ],
    education: [{ school: "IT University of Copenhagen", degree: "M.Sc.", field: "Digital Design", start: "2016-09-01", end: "2018-06-01" }],
    skills: ["Product Design", "UX Research", "Prototyping", "Information Architecture", "Figma"],
  },
  {
    key: "raj", name: "Raj Mehta", email: "raj@profbridge.example.test",
    headline: "Backend Engineer at Brightstack | APIs, queues and other reliable plumbing",
    location: "Bangalore, IN", about: "Backend engineer who loves idempotent consumers and hates mystery retries. I build billing and messaging plumbing, and I keep a running list of API design mistakes so you do not have to make them.",
    avatarHue: 60, bannerHue: 45, openToWork: false,
    experience: [
      { title: "Backend Engineer", company: "Brightstack", location: "Bangalore, IN", start: "2020-04-01", end: null, current: true, description: "Billing platform and notification service. Zero double-charges in 18 months; idempotency keys everywhere." },
      { title: "Software Engineer", company: "Meridian Analytics", location: "Bangalore, IN", start: "2017-07-01", end: "2020-03-01", current: false, description: "ETL and reporting APIs for enterprise clients." },
    ],
    education: [{ school: "IIT Bombay", degree: "B.Tech", field: "Computer Science", start: "2013-07-01", end: "2017-05-01" }],
    skills: ["Node.js", "API Design", "Message Queues", "PostgreSQL", "System Design"],
  },
  {
    key: "chloe", name: "Chloe Dubois", email: "chloe@profbridge.example.test",
    headline: "Content Strategist at Studio Lumen | Words that do the heavy lifting",
    location: "Paris, FR", about: "Content strategist making product copy sound like a helpful human instead of a legal department. Voice systems, microcopy and the occasional manifesto.",
    avatarHue: 310, bannerHue: 330, openToWork: false,
    experience: [
      { title: "Content Strategist", company: "Studio Lumen", location: "Paris, FR", start: "2021-02-01", end: null, current: true, description: "Voice and content systems for 10+ product launches. Error-message rewrite cut support contacts 19%." },
      { title: "Copywriter", company: "Harbor Agency", location: "Paris, FR", start: "2018-05-01", end: "2021-01-01", current: false, description: "Brand copy for consumer and B2B clients." },
    ],
    education: [{ school: "Sciences Po Paris", degree: "M.A.", field: "Communications", start: "2016-09-01", end: "2018-06-01" }],
    skills: ["Content Strategy", "UX Writing", "Brand Voice", "Editing", "Localization"],
  },
  {
    key: "ben", name: "Ben Carter", email: "ben@profbridge.example.test",
    headline: "QA Engineer at Fernway | Breaking things so users don't have to",
    location: "Remote (UK)", about: "QA engineer automating the boring checks so humans can do exploratory testing. I build contract tests, flake hunts and release gates that mean something.",
    avatarHue: 140, bannerHue: 160, openToWork: true,
    experience: [
      { title: "QA Engineer", company: "Fernway", location: "Remote (UK)", start: "2020-08-01", end: null, current: true, description: "Test strategy for web and mobile. Flaky-test rate down from 8% to under 1%." },
      { title: "Support Engineer", company: "Brightstack", location: "London, UK", start: "2017-03-01", end: "2020-07-01", current: false, description: "Customer-facing debugging that turned into a love of repro steps." },
    ],
    education: [{ school: "University of Manchester", degree: "B.Sc.", field: "Computer Science", start: "2014-09-01", end: "2017-06-01" }],
    skills: ["Test Automation", "Quality Assurance", "CI/CD", "Exploratory Testing", "TypeScript"],
  },
  {
    key: "yuki", name: "Yuki Tanaka", email: "yuki@profbridge.example.test",
    headline: "Data Analyst at Meridian Analytics | Dashboards with opinions",
    location: "Tokyo, JP", about: "Data analyst building dashboards with opinions — every chart answers a question someone actually asked. SQL-first, stakeholder-friendly, allergic to vanity metrics.",
    avatarHue: 290, bannerHue: 270, openToWork: false,
    experience: [
      { title: "Data Analyst", company: "Meridian Analytics", location: "Tokyo, JP", start: "2021-05-01", end: null, current: true, description: "Executive and product analytics for enterprise clients. Rebuilt the KPI layer used by 12 accounts." },
      { title: "Business Analyst", company: "Harbor Agency", location: "Tokyo, JP", start: "2018-04-01", end: "2021-04-01", current: false, description: "Reporting and campaign analysis for consumer brands." },
    ],
    education: [{ school: "Hitotsubashi University", degree: "B.A.", field: "Economics", start: "2014-04-01", end: "2018-03-01" }],
    skills: ["SQL", "Data Visualization", "Analytics", "Stakeholder Management", "Python"],
  },
  {
    key: "lucas", name: "Lucas Meyer", email: "lucas@profbridge.example.test",
    headline: "Mobile Engineer at Fernway | React Native, offline-first apps",
    location: "Munich, DE", about: "Mobile engineer building offline-first apps that sync without drama. React Native, careful battery budgets and crash-free rates I brag about at family dinners.",
    avatarHue: 210, bannerHue: 190, openToWork: false,
    experience: [
      { title: "Mobile Engineer", company: "Fernway", location: "Munich, DE", start: "2021-01-01", end: null, current: true, description: "Lead mobile engineer for the field app used by 80k technicians. Offline sync rebuilt; crash-free sessions 99.8%." },
      { title: "Frontend Engineer", company: "Studio Lumen", location: "Berlin, DE", start: "2018-06-01", end: "2020-12-01", current: false, description: "Web apps and design-system components." },
    ],
    education: [{ school: "TU Munich", degree: "B.Sc.", field: "Informatics", start: "2015-10-01", end: "2018-09-01" }],
    skills: ["React Native", "Mobile Development", "TypeScript", "Offline Sync", "Performance"],
  },
  {
    key: "fatima", name: "Fatima Al-Sayed", email: "fatima@profbridge.example.test",
    headline: "Finance Manager at Helix Health | Budgets that survive contact with reality",
    location: "Dubai, AE", about: "Finance manager translating strategy into budgets teams can actually execute. I partner with product and ops on unit economics, and I believe a good forecast is a kindness to everyone downstream.",
    avatarHue: 25, bannerHue: 15, openToWork: false,
    experience: [
      { title: "Finance Manager", company: "Helix Health", location: "Dubai, AE", start: "2020-10-01", end: null, current: true, description: "FP&A for product orgs. Rolling forecast adopted by 6 departments; variance reporting cut in half." },
      { title: "Financial Analyst", company: "Meridian Analytics", location: "Dubai, AE", start: "2017-09-01", end: "2020-09-01", current: false, description: "Client profitability and pricing analysis." },
    ],
    education: [{ school: "American University of Dubai", degree: "B.B.A.", field: "Finance", start: "2013-09-01", end: "2017-06-01" }],
    skills: ["Financial Planning", "Forecasting", "Unit Economics", "SQL", "Stakeholder Management"],
  },
  {
    key: "noah", name: "Noah Kim", email: "noah@profbridge.example.test",
    headline: "AI Product Manager at Cascade Cloud | Responsible AI, shipped",
    location: "San Francisco, CA", about: "AI product manager shipping responsible AI features with evals, guardrails and honest UX. I write the launch criteria before the model card, not after.",
    avatarHue: 250, bannerHue: 230, openToWork: true,
    experience: [
      { title: "AI Product Manager", company: "Cascade Cloud", location: "San Francisco, CA", start: "2022-02-01", end: null, current: true, description: "PM for AI summarization features. Built eval gates that blocked two launches — and saved us from both." },
      { title: "Product Manager", company: "Northwind Labs", location: "Seattle, WA", start: "2019-03-01", end: "2022-01-01", current: false, description: "Collaboration features; led integrations program." },
    ],
    education: [{ school: "UC Berkeley", degree: "M.B.A.", field: "Technology Management", start: "2017-08-01", end: "2019-05-01" }],
    skills: ["AI Product Management", "Product Strategy", "Experimentation", "Responsible AI", "Analytics"],
  },
];

interface CompanySeed {
  slug: string;
  name: string;
  tagline: string;
  industry: string;
  size: string;
  location: string;
  website: string;
  description: string;
  hue: number;
  followers: number;
}

const COMPANIES: CompanySeed[] = [
  { slug: "northwind-labs", name: "Northwind Labs", tagline: "Calm collaboration software for distributed teams", industry: "Software", size: "501-1,000 employees", location: "Seattle, WA", website: "https://northwind.example.test", description: "Northwind Labs builds workspace software used by 40,000+ teams. We believe great tools are quiet, fast and honest about what they do not do. Hiring across product, engineering and customer success.", hue: 210, followers: 48210 },
  { slug: "cascade-cloud", name: "Cascade Cloud", tagline: "Infrastructure that stays boring at 10x scale", industry: "Cloud Infrastructure", size: "1,001-5,000 employees", location: "Austin, TX", website: "https://cascade.example.test", description: "Cascade Cloud provides ingestion, storage and observability infrastructure processing billions of events a day. Our customers stay because we are boring in the ways that matter: uptime, latency and predictable bills.", hue: 190, followers: 91540 },
  { slug: "helix-health", name: "Helix Health", tagline: "Software that gives care teams their time back", industry: "Health Technology", size: "501-1,000 employees", location: "Boston, MA", website: "https://helix.example.test", description: "Helix Health builds documentation and coordination tools for clinics and care teams. Our models and workflows are evaluated like medical devices — because clinicians trust them like ones.", hue: 320, followers: 33890 },
  { slug: "fernway", name: "Fernway", tagline: "Field service software for teams that work with their hands", industry: "Software", size: "201-500 employees", location: "Portland, OR", website: "https://fernway.example.test", description: "Fernway helps field service teams schedule, dispatch and document work — offline-first, on any device. 80,000 technicians start their day with Fernway.", hue: 150, followers: 18760 },
  { slug: "brightstack", name: "Brightstack", tagline: "Billing and lifecycle tools for growing SaaS", industry: "Fintech Software", size: "201-500 employees", location: "Denver, CO", website: "https://brightstack.example.test", description: "Brightstack provides billing, dunning and lifecycle messaging for subscription businesses. We obsess over the unglamorous details: retries, receipts and renewal emails people actually open.", hue: 45, followers: 22130 },
  { slug: "studio-lumen", name: "Studio Lumen", tagline: "Brand and product design studio", industry: "Design Services", size: "51-200 employees", location: "Brooklyn, NY", website: "https://lumen.example.test", description: "Studio Lumen is a brand and product design studio partnering with ambitious startups. Identity systems, product design and the guidelines that keep them alive after launch.", hue: 20, followers: 12480 },
  { slug: "meridian-analytics", name: "Meridian Analytics", tagline: "Analytics and security consulting for enterprises", industry: "Consulting", size: "501-1,000 employees", location: "Chicago, IL", website: "https://meridian.example.test", description: "Meridian Analytics helps enterprises turn data into decisions — and keep those decisions secure. Analytics engineering, experimentation and AppSec under one roof.", hue: 230, followers: 27450 },
  { slug: "harbor-agency", name: "Harbor Agency", tagline: "Creative agency for consumer and B2B brands", industry: "Marketing", size: "51-200 employees", location: "Boston, MA", website: "https://harbor.example.test", description: "Harbor Agency crafts campaigns and content for consumer and B2B brands. Strategy first, channels second, awards occasionally.", hue: 180, followers: 9870 },
];

interface JobSeed {
  key: string;
  title: string;
  companySlug: string;
  location: string;
  workplace: "Remote" | "Hybrid" | "On-site";
  type: "Full-time" | "Part-time" | "Contract" | "Internship";
  level: string;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string;
  skills: string[];
  applicants: number;
  daysAgo: number;
}

const JOBS: JobSeed[] = [
  { key: "nw-pm", title: "Senior Product Manager, Workspace", companySlug: "northwind-labs", location: "Seattle, WA", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 165000, salaryMax: 210000, description: "Own the roadmap for our core workspace surfaces. You will partner with design and engineering on activation, collaboration and the admin experience. We are looking for a PM who writes crisp specs, runs honest experiments and cares about empty states.\n\nWhat you will do:\n- Define quarterly bets with measurable outcomes\n- Run continuous discovery with 5+ customer teams\n- Ship with a design-engineering trio, not hand-offs\n\nWhat you bring: 5+ years PM experience, strong analytics fluency, and a portfolio of shipped collaboration features.", skills: ["Product Strategy", "Roadmapping", "Analytics", "User Research"], applicants: 214, daysAgo: 3 },
  { key: "nw-designer", title: "Product Designer", companySlug: "northwind-labs", location: "Remote (US)", workplace: "Remote", type: "Full-time", level: "Mid-Senior level", salaryMin: 130000, salaryMax: 175000, description: "Design calm, measurable interfaces for distributed teams. You will own surfaces end-to-end — research, flows, prototypes in code when behavior matters — and measure success in task completion.\n\nWe value systems thinking, honest metrics and designers who ship.", skills: ["Product Design", "UX Research", "Prototyping", "Figma"], applicants: 167, daysAgo: 6 },
  { key: "cc-swe", title: "Senior Software Engineer, Ingestion", companySlug: "cascade-cloud", location: "Austin, TX", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 185000, salaryMax: 240000, description: "Build the ingestion pipeline processing 2B events/day. Cursor pagination, lean projections and boring reliability are our love language.\n\nYou will: design APIs that stay fast at 10x, own on-call for your services, and write postmortems people actually read.", skills: ["TypeScript", "Node.js", "Distributed Systems", "API Design", "System Design"], applicants: 342, daysAgo: 2 },
  { key: "cc-devops", title: "DevOps Engineer, Platform", companySlug: "cascade-cloud", location: "Toronto, CA", workplace: "Remote", type: "Full-time", level: "Mid-Senior level", salaryMin: 150000, salaryMax: 195000, description: "Own the Kubernetes platform for 40+ services. Error budgets, observability and automation that makes on-call boring.\n\nExperience with Terraform, CI/CD and incident management required.", skills: ["Kubernetes", "CI/CD", "Terraform", "Observability"], applicants: 128, daysAgo: 9 },
  { key: "cc-ai-pm", title: "AI Product Manager", companySlug: "cascade-cloud", location: "San Francisco, CA", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 190000, salaryMax: 250000, description: "Ship responsible AI features with evals and guardrails. You will write launch criteria before model cards, partner with ML engineering, and design UX that communicates uncertainty honestly.", skills: ["AI Product Management", "Product Strategy", "Experimentation", "Responsible AI"], applicants: 289, daysAgo: 4 },
  { key: "hh-ds", title: "Data Scientist, Clinical ML", companySlug: "helix-health", location: "Boston, MA", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 170000, salaryMax: 220000, description: "Build and evaluate models that give clinicians their time back. You will own evaluation harnesses, monitor drift in production and explain uncertainty to care teams without jargon.", skills: ["Machine Learning", "Python", "Experimentation", "SQL"], applicants: 198, daysAgo: 5 },
  { key: "hh-uxr", title: "UX Researcher, Care Workflows", companySlug: "helix-health", location: "Berlin, DE", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior level", salaryMin: 95000, salaryMax: 125000, description: "Study how clinicians actually work — shadowing, diary studies and mixed methods. Your findings should survive the trip from research repo to roadmap.", skills: ["UX Research", "Mixed Methods", "Usability Testing", "Service Design"], applicants: 87, daysAgo: 11 },
  { key: "hh-finance", title: "Finance Manager, FP&A", companySlug: "helix-health", location: "Dubai, AE", workplace: "On-site", type: "Full-time", level: "Manager", salaryMin: 110000, salaryMax: 145000, description: "Partner with product and ops on unit economics and rolling forecasts. Translate strategy into budgets teams can execute.", skills: ["Financial Planning", "Forecasting", "Unit Economics", "SQL"], applicants: 64, daysAgo: 14 },
  { key: "fw-em", title: "Engineering Manager, Platform", companySlug: "fernway", location: "Portland, OR", workplace: "Hybrid", type: "Full-time", level: "Manager", salaryMin: 175000, salaryMax: 225000, description: "Manage two platform teams (14 engineers). Coach leads, unblock platform work and protect focus time like a production resource.", skills: ["Engineering Management", "Team Leadership", "Platform Engineering", "Coaching"], applicants: 156, daysAgo: 7 },
  { key: "fw-mobile", title: "Mobile Engineer (React Native)", companySlug: "fernway", location: "Munich, DE", workplace: "Remote", type: "Full-time", level: "Mid-Senior level", salaryMin: 105000, salaryMax: 140000, description: "Build offline-first field apps used by 80k technicians. React Native, careful sync design and crash-free rates worth bragging about.", skills: ["React Native", "Mobile Development", "TypeScript", "Offline Sync"], applicants: 143, daysAgo: 8 },
  { key: "fw-qa", title: "QA Engineer, Automation", companySlug: "fernway", location: "Remote (UK)", workplace: "Remote", type: "Full-time", level: "Mid level", salaryMin: 80000, salaryMax: 105000, description: "Automate the boring checks so humans can explore. Contract tests, flake hunts and release gates that mean something.", skills: ["Test Automation", "Quality Assurance", "CI/CD", "TypeScript"], applicants: 92, daysAgo: 12 },
  { key: "bs-growth", title: "Growth Marketing Lead", companySlug: "brightstack", location: "Denver, CO", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 135000, salaryMax: 175000, description: "Own lifecycle and PLG motions. Fix activation before buying clicks. Pricing experiments and onboarding emails included.", skills: ["Growth Marketing", "Lifecycle Marketing", "Experimentation", "Analytics"], applicants: 178, daysAgo: 3 },
  { key: "bs-backend", title: "Backend Engineer, Billing", companySlug: "brightstack", location: "Bangalore, IN", workplace: "Hybrid", type: "Full-time", level: "Mid-Senior level", salaryMin: 90000, salaryMax: 130000, description: "Build billing plumbing with idempotency keys everywhere and zero double-charges. Queues, retries and receipts — done properly.", skills: ["Node.js", "API Design", "Message Queues", "PostgreSQL"], applicants: 231, daysAgo: 6 },
  { key: "sl-brand", title: "Brand Designer", companySlug: "studio-lumen", location: "Brooklyn, NY", workplace: "On-site", type: "Full-time", level: "Mid level", salaryMin: 95000, salaryMax: 130000, description: "Craft identity systems that survive contact with real products. Strategy to shipped guidelines, with hand-lettering when the brief calls for it.", skills: ["Brand Identity", "Typography", "Art Direction", "Figma"], applicants: 264, daysAgo: 10 },
  { key: "sl-frontend", title: "Frontend Engineer, Design Engineering", companySlug: "studio-lumen", location: "Chicago, IL", workplace: "Remote", type: "Full-time", level: "Mid-Senior level", salaryMin: 140000, salaryMax: 185000, description: "Sweat the last 4px and the first tab stop. Build accessible component libraries used by multiple product teams.", skills: ["React", "TypeScript", "Accessibility", "Design Systems"], applicants: 187, daysAgo: 4 },
  { key: "ma-security", title: "Security Engineer, AppSec", companySlug: "meridian-analytics", location: "New York, NY", workplace: "Hybrid", type: "Full-time", level: "Senior level", salaryMin: 165000, salaryMax: 215000, description: "Practice AppSec developers actually adopt: threat modeling in design reviews, paved roads for auth, findings written like bug reports.", skills: ["Application Security", "Threat Modeling", "Cloud Security", "TypeScript"], applicants: 119, daysAgo: 13 },
  { key: "ma-analyst", title: "Data Analyst", companySlug: "meridian-analytics", location: "Tokyo, JP", workplace: "Hybrid", type: "Full-time", level: "Mid level", salaryMin: 75000, salaryMax: 100000, description: "Build dashboards with opinions. SQL-first analytics for enterprise clients; every chart answers a real question.", skills: ["SQL", "Data Visualization", "Analytics", "Python"], applicants: 203, daysAgo: 15 },
  { key: "ha-content", title: "Content Strategist", companySlug: "harbor-agency", location: "Paris, FR", workplace: "Hybrid", type: "Contract", level: "Mid-Senior level", salaryMin: 70000, salaryMax: 95000, description: "Make product copy sound like a helpful human. Voice systems, microcopy and error messages that reduce support contacts.", skills: ["Content Strategy", "UX Writing", "Brand Voice", "Editing"], applicants: 98, daysAgo: 16 },
  { key: "nw-csm", title: "Customer Success Manager", companySlug: "northwind-labs", location: "London, UK", workplace: "Hybrid", type: "Full-time", level: "Mid level", salaryMin: 85000, salaryMax: 110000, description: "Partner with 45 enterprise accounts on health scores, QBRs and retention. You will hear good news first — and deliver bad news early.", skills: ["Customer Success", "Account Management", "Retention", "Forecasting"], applicants: 76, daysAgo: 18 },
  { key: "cc-tw", title: "Technical Writer", companySlug: "cascade-cloud", location: "Remote (US)", workplace: "Remote", type: "Full-time", level: "Mid level", salaryMin: 105000, salaryMax: 140000, description: "Turn tribal knowledge into docs engineers finish. API reference, quickstarts and changelogs everybody reads.", skills: ["Technical Writing", "Documentation", "API Documentation"], applicants: 134, daysAgo: 20 },
  { key: "fw-intern", title: "Software Engineering Intern", companySlug: "fernway", location: "Portland, OR", workplace: "On-site", type: "Internship", level: "Entry level", salaryMin: 45000, salaryMax: 55000, description: "12-week internship with a real team and a real launch. Mentorship, code reviews and a demo day that is not a formality.", skills: ["TypeScript", "React", "Git"], applicants: 412, daysAgo: 21 },
  { key: "hh-parttime", title: "Clinical Data Annotator (Part-time)", companySlug: "helix-health", location: "Remote (US)", workplace: "Remote", type: "Part-time", level: "Entry level", salaryMin: 40000, salaryMax: 52000, description: "Part-time annotation work supporting clinical ML evaluation. Training provided; healthcare experience a plus, curiosity required.", skills: ["Attention to Detail", "Data Quality"], applicants: 58, daysAgo: 24 },
];

const POST_TEXTS: { author: string; content: string; mediaKind: "none" | "gradient" | "poll" | "article"; mediaTitle: string; mediaSubtitle: string; hue: number; daysAgo: number }[] = [
  { author: "maya", content: "We shipped the new onboarding flow this week. The biggest win was not the redesign — it was deleting 11 steps. Activation is up 23% and support tickets about setup are down by a third. What did you remove from your onboarding lately?", mediaKind: "gradient", mediaTitle: "Less onboarding, more activation", mediaSubtitle: "11 steps deleted · +23% week-1 activation", hue: 210, daysAgo: 1 },
  { author: "alex", content: "Unpopular opinion: your API does not need a cache yet. It needs an index. We cut p95 latency 40% this quarter with two compound indexes and lean projections — no Redis, no invalidation headaches. Measure first, cache second.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 200, daysAgo: 2 },
  { author: "priya", content: "A model that is 94% accurate can still be the wrong model. This week our evaluation harness caught a leakage bug that would have looked great in the lab and failed quietly in clinics. Evaluation is a product feature. Treat it like one.", mediaKind: "article", mediaTitle: "Evaluation is a product feature", mediaSubtitle: "How we caught a leakage bug before launch", hue: 320, daysAgo: 3 },
  { author: "jordan", content: "We made Wednesdays meeting-free three months ago. Deep work blocks went up, deploy frequency went up, and — the metric I did not expect — PR review quality went up because people actually had time to read each other's code. Protect focus like a production resource.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 150, daysAgo: 4 },
  { author: "sofia", content: "A brand system that only works in the deck is not a brand system. This identity shipped with motion specs, empty-state illustrations and a 'please don't' page. The guidelines nobody reads are the ones written for designers instead of users.", mediaKind: "gradient", mediaTitle: "Brand systems that survive launch", mediaSubtitle: "Identity, motion and the dreaded don'ts page", hue: 20, daysAgo: 5 },
  { author: "marcus", content: "Hot take from our funnel review: we fixed activation before buying more clicks, and trial-to-paid jumped from 18% to 27%. The cheapest growth lever is usually the leak you already have. Where is yours?", mediaKind: "poll", mediaTitle: "Where is your biggest funnel leak?", mediaSubtitle: "Activation vs. pricing vs. onboarding emails", hue: 45, daysAgo: 6 },
  { author: "lena", content: "Shadowing nurses for three days taught us more than six months of stakeholder interviews. The workflow diagram said 'document after the visit.' Reality: documentation happens in fragments, between rooms, on paper scraps. Design for the scraps.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 280, daysAgo: 7 },
  { author: "david", content: "On-call should be boring. We got there with error budgets, two dashboards that matter, and runbooks written like letters to a tired friend at 3am. Incident count is down 35% year over year. Boring is a feature.", mediaKind: "gradient", mediaTitle: "Boring on-call is a feature", mediaSubtitle: "Error budgets · runbooks · calm nights", hue: 190, daysAgo: 8 },
  { author: "aisha", content: "Our health score predicted churn 6 weeks early last quarter — not because the model is magic, but because CS and product finally agreed on what 'healthy' means. Retention is a team sport, and the scoreboard should be shared.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 330, daysAgo: 9 },
  { author: "tom", content: "Accessibility review tip: tab through your own product with the screen covered. If you cannot tell where focus is, neither can your users. We fixed 40+ focus-order issues this month and every single one made the product feel more polished.", mediaKind: "article", mediaTitle: "Tab through it like you mean it", mediaSubtitle: "40 focus-order fixes and what they taught us", hue: 120, daysAgo: 10 },
  { author: "nina", content: "The unglamorous 90% of ML: data contracts, drift dashboards and graceful degradation. Our feature store now blocks silent schema changes before they reach a model. Production ML is mostly plumbing — good plumbing.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 300, daysAgo: 11 },
  { author: "sam", content: "Quickstart completion went up 41% after we rewrote it as a checklist with one command per step and deleted everything clever. Docs are a product surface. Measure them like one.", mediaKind: "gradient", mediaTitle: "Docs are a product surface", mediaSubtitle: "+41% quickstart completion after the rewrite", hue: 90, daysAgo: 12 },
  { author: "grace", content: "Time-to-productivity dropped from 6 weeks to 3 when we rebuilt onboarding around week-one wins instead of week-one paperwork. New hires shipped something real by Friday. Belonging is a schedule, not a slogan.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 350, daysAgo: 13 },
  { author: "omar", content: "Threat modeling works best when it is boring: 45 minutes in design review, three questions, one page. Our critical findings dropped 60% after we made it a paved road instead of a security gate. Security that developers adopt beats security that developers route around.", mediaKind: "poll", mediaTitle: "Where does threat modeling live on your team?", mediaSubtitle: "Design review, security team, or nowhere yet?", hue: 230, daysAgo: 14 },
  { author: "emma", content: "We reduced support tickets 28% by fixing information architecture, not by adding help articles. When settings are findable, nobody needs the docs. Measure success in task completion, not compliments.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 170, daysAgo: 15 },
  { author: "raj", content: "18 months, zero double-charges. The secret is boring: idempotency keys on every mutating endpoint, consumers that can safely replay, and retries with jitter instead of hope. Reliability is a design decision.", mediaKind: "gradient", mediaTitle: "Zero double-charges in 18 months", mediaSubtitle: "Idempotency keys, safe replays, jittered retries", hue: 60, daysAgo: 16 },
  { author: "chloe", content: "We rewrote our error messages like a helpful human instead of a legal department. Support contacts dropped 19%. 'Something went wrong' is not a message — it is a shrug. Tell people what happened and what to do next.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 310, daysAgo: 17 },
  { author: "ben", content: "Flaky tests are a tax on every deploy. We hunted ours from 8% to under 1% by quarantining with owners, fixing shared-state leaks, and treating flakes as bugs with SLAs. Your CI pipeline is a product too.", mediaKind: "article", mediaTitle: "Flaky tests are a tax", mediaSubtitle: "From 8% flakes to under 1% — the playbook", hue: 140, daysAgo: 18 },
  { author: "yuki", content: "Every dashboard should answer a question someone actually asked. We deleted 30 vanity charts this quarter and replaced them with 6 decision-ready views. Fewer charts, more decisions.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 290, daysAgo: 19 },
  { author: "lucas", content: "Offline-first is a trust feature. Our field app now syncs 80k technicians' work without drama — conflict resolution you can explain in one sentence. Crash-free sessions at 99.8% and counting.", mediaKind: "gradient", mediaTitle: "Offline-first is a trust feature", mediaSubtitle: "80k technicians · 99.8% crash-free sessions", hue: 210, daysAgo: 20 },
  { author: "fatima", content: "A good forecast is a kindness to everyone downstream. Our rolling forecast cut variance reporting in half because product, ops and finance finally argue from the same numbers.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 25, daysAgo: 21 },
  { author: "noah", content: "We blocked two AI launches with eval gates this year — and both times the gates saved us. Write launch criteria before the model card, not after. Responsible AI is a shipping discipline.", mediaKind: "poll", mediaTitle: "Do your AI launches have eval gates?", mediaSubtitle: "Blocking gates, advisory checks, or vibes?", hue: 250, daysAgo: 22 },
  { author: "maya", content: "Roadmap reviews are better when every bet has a kill criterion written down in advance. 'What would make us stop?' is the most useful question in product. We ask it before we ask for estimates.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 262, daysAgo: 23 },
  { author: "alex", content: "Postmortems people actually read share three traits: blameless, specific, and short. Ours start with the customer impact, name the exact query or deploy, and end with one owner and one date. Everything else is archaeology.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 200, daysAgo: 24 },
  { author: "priya", content: "Mentoring data scientists this year, the pattern I see most: brilliant modeling, shaky evaluation. If you can only improve one skill in 2026, make it 'how would I know if this is wrong?'", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 320, daysAgo: 25 },
  { author: "jordan", content: "Hiring managers: your interview loop is a product. Candidates experience it like users. Ours has a published rubric, same questions for everyone, and feedback within 48 hours. Offer-accept rate went up 15 points.", mediaKind: "gradient", mediaTitle: "Your interview loop is a product", mediaSubtitle: "Rubrics, consistency and 48-hour feedback", hue: 150, daysAgo: 26 },
  { author: "sofia", content: "Typography is 80% of brand perception and 100% of what clients argue about. We prototype with real content at real sizes before anyone picks a font. Kerning debates are just strategy debates in disguise.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 20, daysAgo: 27 },
  { author: "marcus", content: "Lifecycle emails that respect the reader: one job per email, plain-language subject lines, and a footer that admits you can leave. Unsubscribes down, replies up. Trust compounds.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 45, daysAgo: 28 },
  { author: "lena", content: "Diary studies beat surveys for behavior questions. Sixty nurses, two weeks, one shared notebook habit — we learned where documentation really happens. Methods are choices; choose the one that matches the question.", mediaKind: "article", mediaTitle: "Design for the paper scraps", mediaSubtitle: "What diary studies taught us about clinical work", hue: 280, daysAgo: 29 },
  { author: "david", content: "Automate the toil you do three times. The fourth time is a script, the fifth is a service, the sixth is a platform. We deleted 200 hours of manual deploys this year — and on-call got quieter every month.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 190, daysAgo: 30 },
  { author: "aisha", content: "QBRs people look forward to exist. Ours start with the customer's wins, then the numbers, then the roadmap — in that order. Retention follows respect.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 330, daysAgo: 31 },
  { author: "tom", content: "Design systems fail when they are libraries instead of products. Ours has a changelog, office hours and a deprecation policy. Adoption followed accountability.", mediaKind: "poll", mediaTitle: "Does your design system have a changelog?", mediaSubtitle: "Products need release notes — even internal ones", hue: 120, daysAgo: 32 },
  { author: "nina", content: "Shadow deployments caught a training-serving skew last week that offline evals missed completely. If your model has never been wrong in shadow mode, you are not looking closely enough.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 300, daysAgo: 33 },
  { author: "sam", content: "The best changelog entry I wrote this year was eleven words: 'You can now filter by status. Keyboard shortcut: F.' Brevity is a feature. So is telling people what changed for them, not for you.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 90, daysAgo: 34 },
  { author: "grace", content: "Structured interviews are not bureaucracy — they are fairness infrastructure. Same questions, scored rubrics, diverse panels. Quality of hire went up and so did candidate trust scores.", mediaKind: "gradient", mediaTitle: "Fairness is infrastructure", mediaSubtitle: "Structured loops, scored rubrics, real trust", hue: 350, daysAgo: 35 },
  { author: "omar", content: "Short-lived credentials everywhere, no long-lived secrets in code. It took a quarter of boring migrations and now 'leaked key' postmortems are a genre we no longer publish.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 230, daysAgo: 36 },
  { author: "emma", content: "Prototype in code when the question is about behavior. Our settings redesign was validated with a clickable fake in two days — and killed the wrong direction before it cost a sprint.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 170, daysAgo: 37 },
  { author: "raj", content: "API design mistake I keep seeing: pagination that changes order between pages. Cursor pagination with a stable sort key is not optional at scale — it is the difference between a feed and a slot machine.", mediaKind: "article", mediaTitle: "Pagination is a correctness feature", mediaSubtitle: "Stable cursors, honest ordering, no slot machines", hue: 60, daysAgo: 38 },
  { author: "chloe", content: "Voice systems beat style guides. When support, product and marketing write from the same three principles, the brand sounds like one person. We wrote ours on an index card. It fits.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 310, daysAgo: 39 },
  { author: "ben", content: "Exploratory testing finds what scripts cannot: the weird path real users take at 2am. We protect two hours a week for it, charters and all. Automation guards the known; exploration hunts the unknown.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 140, daysAgo: 40 },
  { author: "yuki", content: "SQL-first analytics keeps me honest. If I cannot write the query, I do not understand the question yet. Dashboards come after definitions, never before.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 290, daysAgo: 41 },
  { author: "lucas", content: "Battery budget is a design constraint. Our sync engine batches, defers and compresses — technicians notice none of it, which is exactly the point. Invisible engineering is still engineering.", mediaKind: "gradient", mediaTitle: "Invisible engineering", mediaSubtitle: "Sync that technicians never have to think about", hue: 210, daysAgo: 42 },
  { author: "fatima", content: "Unit economics reviews work when product brings usage data and finance brings questions, not verdicts. Our best pricing decision this year came from that exact meeting format.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 25, daysAgo: 43 },
  { author: "noah", content: "AI features need uncertainty UX. When the model is unsure, the interface should say so — with a confidence cue and an easy correction path. Trust is built in the 'maybe' moments.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 250, daysAgo: 44 },
  { author: "maya", content: "Celebrating a launch this week: the team that deleted 11 onboarding steps also wrote the migration guide, the support macros and the changelog. Shipping is a team sport all the way down.", mediaKind: "none", mediaTitle: "", mediaSubtitle: "", hue: 262, daysAgo: 45 },
];

const COMMENT_TEXTS = [
  "This is exactly right — we saw the same pattern after our redesign.",
  "Strongly agree. The boring fundamentals beat the shiny features every time.",
  "We tried something similar last quarter and the results surprised us too.",
  "Great breakdown. Saving this for our next planning session.",
  "The part about measuring first really resonates. We learned that the hard way.",
  "Would love to hear more about how you validated this with users.",
  "This matches what our data shows as well. Thanks for sharing.",
  "Interesting perspective — we took the opposite approach and got burned. Lesson learned.",
  "Well said. The team sport framing is spot on.",
  "We adopted this exact practice and it changed our roadmap conversations.",
];

async function upsertBySeedKey(
  model: { updateOne: (f: object, u: object, o: object) => Promise<unknown> },
  seedKey: string,
  doc: Record<string, unknown>,
) {
  await model.updateOne({ seedKey }, { $setOnInsert: doc }, { upsert: true });
}

async function main() {
  await connectDB();
  const name = dbName();
  if (!name.endsWith("_ref") || process.env.NODE_ENV === "production") {
    throw new Error(`Refusing to seed unexpected database: ${name}`);
  }
  console.log(`Seeding database: ${name}`);

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  // Users
  const userIds = new Map<string, Types.ObjectId>();
  for (const p of PEOPLE) {
    const seedKey = `user:${p.key}`;
    const existing = await User.findOne({ seedKey }).select("_id").lean();
    if (!existing) {
      await upsertBySeedKey(User, seedKey, {
        seedKey,
        email: p.email,
        passwordHash,
        name: p.name,
        headline: p.headline,
        about: p.about,
        location: p.location,
        avatarHue: p.avatarHue,
        bannerHue: p.bannerHue,
        openToWork: p.openToWork,
        experience: p.experience.map((e) => ({
          title: e.title,
          company: e.company,
          location: e.location,
          startDate: new Date(e.start),
          endDate: e.end ? new Date(e.end) : null,
          current: e.current,
          description: e.description,
        })),
        education: p.education.map((e) => ({
          school: e.school,
          degree: e.degree,
          field: e.field,
          startDate: new Date(e.start),
          endDate: new Date(e.end),
          description: "",
        })),
        skills: p.skills.map((name) => ({ name, endorsements: 0 })),
      });
    }
    const doc = await User.findOne({ seedKey }).select("_id").lean();
    if (doc) userIds.set(p.key, doc._id as Types.ObjectId);
  }

  // Companies
  const companyIds = new Map<string, Types.ObjectId>();
  for (const c of COMPANIES) {
    const seedKey = `company:${c.slug}`;
    await upsertBySeedKey(Company, seedKey, {
      seedKey,
      name: c.name,
      slug: c.slug,
      tagline: c.tagline,
      industry: c.industry,
      size: c.size,
      location: c.location,
      website: c.website,
      description: c.description,
      hue: c.hue,
      followerCount: c.followers,
    });
    const doc = await Company.findOne({ seedKey }).select("_id").lean();
    if (doc) companyIds.set(c.slug, doc._id as Types.ObjectId);
  }

  // Connections: ring + hub graph, deterministic
  const keys = PEOPLE.map((p) => p.key);
  const connPairs = new Set<string>();
  const addPair = (a: string, b: string) => {
    if (a === b) return;
    const k = [a, b].sort().join(":");
    connPairs.add(k);
  };
  // Maya hub
  for (const k of keys) if (k !== "maya") addPair("maya", k);
  // Alex hub subset
  for (const k of ["priya", "jordan", "david", "raj", "noah", "nina", "tom", "ben"]) addPair("alex", k);
  // Priya hub subset
  for (const k of ["lena", "nina", "yuki", "fatima", "noah"]) addPair("priya", k);
  // Ring for breadth
  for (let i = 0; i < keys.length; i++) {
    addPair(keys[i], keys[(i + 1) % keys.length]);
    addPair(keys[i], keys[(i + 3) % keys.length]);
  }
  let connCount = 0;
  void connCount;
  for (const pair of connPairs) {
    const [a, b] = pair.split(":");
    const seedKey = `conn:${pair}`;
    const existing = await Connection.findOne({ seedKey }).select("_id").lean();
    if (!existing) {
      await Connection.updateOne(
        { seedKey },
        {
          $setOnInsert: {
            seedKey,
            requesterId: userIds.get(a),
            addresseeId: userIds.get(b),
            status: "accepted",
          },
        },
        { upsert: true },
      );
    }
    connCount++;
  }
  // A few pending invitations for demo users
  const pendingPairs: [string, string][] = [
    ["sofia", "marcus"],
    ["ben", "lucas"],
    ["chloe", "emma"],
  ];
  for (const [a, b] of pendingPairs) {
    const seedKey = `conn-pending:${a}:${b}`;
    await Connection.updateOne(
      { seedKey },
      {
        $setOnInsert: {
          seedKey,
          requesterId: userIds.get(a),
          addresseeId: userIds.get(b),
          status: "pending",
        },
      },
      { upsert: true },
    );
  }

  // Company follows for demo users
  const followPlan: [string, string][] = [
    ["maya", "northwind-labs"], ["maya", "cascade-cloud"],
    ["alex", "cascade-cloud"], ["alex", "brightstack"], ["alex", "meridian-analytics"],
    ["priya", "helix-health"], ["priya", "meridian-analytics"],
    ["jordan", "fernway"], ["sofia", "studio-lumen"], ["marcus", "brightstack"],
    ["lena", "helix-health"], ["david", "cascade-cloud"], ["aisha", "northwind-labs"],
    ["tom", "studio-lumen"], ["nina", "helix-health"], ["sam", "cascade-cloud"],
    ["grace", "fernway"], ["omar", "meridian-analytics"], ["emma", "northwind-labs"],
    ["raj", "brightstack"], ["chloe", "studio-lumen"], ["ben", "fernway"],
    ["yuki", "meridian-analytics"], ["lucas", "fernway"], ["fatima", "helix-health"],
    ["noah", "cascade-cloud"],
  ];
  for (const [userKey, slug] of followPlan) {
    const userId = userIds.get(userKey);
    const companyId = companyIds.get(slug);
    if (!userId || !companyId) continue;
    await CompanyFollow.updateOne(
      { userId, companyId },
      { $setOnInsert: { userId, companyId } },
      { upsert: true },
    );
  }

  // Jobs
  const jobIds = new Map<string, Types.ObjectId>();
  for (const j of JOBS) {
    const seedKey = `job:${j.key}`;
    const companyId = companyIds.get(j.companySlug);
    if (!companyId) continue;
    await Job.updateOne(
      { seedKey },
      {
        $setOnInsert: {
          seedKey,
          title: j.title,
          companyId,
          location: j.location,
          workplace: j.workplace,
          type: j.type,
          level: j.level,
          salaryMin: j.salaryMin,
          salaryMax: j.salaryMax,
          description: j.description,
          skills: j.skills,
          applicants: j.applicants,
          createdAt: daysAgo(j.daysAgo),
        },
      },
      { upsert: true },
    );
    const doc = await Job.findOne({ seedKey }).select("_id").lean();
    if (doc) jobIds.set(j.key, doc._id as Types.ObjectId);
  }

  // Posts + reactions + comments
  const postIds: Types.ObjectId[] = [];
  const postByIndex = new Map<number, Types.ObjectId>();
  for (let i = 0; i < POST_TEXTS.length; i++) {
    const p = POST_TEXTS[i];
    const seedKey = `post:${i}`;
    const authorId = userIds.get(p.author);
    if (!authorId) continue;
    const existing = await Post.findOne({ seedKey }).select("_id").lean();
    if (!existing) {
      const createdAt = daysAgo(p.daysAgo);
      await Post.updateOne(
        { seedKey },
        {
          $setOnInsert: {
            seedKey,
            authorId,
            content: p.content,
            mediaKind: p.mediaKind,
            mediaHue: p.hue,
            mediaTitle: p.mediaTitle,
            mediaSubtitle: p.mediaSubtitle,
            visibility: "public",
            createdAt,
          },
        },
        { upsert: true },
      );
    }
    const doc = await Post.findOne({ seedKey }).select("_id").lean();
    if (doc) {
      postIds.push(doc._id as Types.ObjectId);
      postByIndex.set(i, doc._id as Types.ObjectId);
    }
  }

  // Reactions: deterministic spread
  const reactionTypes = ["like", "celebrate", "support", "love", "insightful"] as const;
  const fieldFor = (t: string) =>
    t === "like" ? "likeCount" : t === "celebrate" ? "celebrateCount" : t === "support" ? "supportCount" : t === "love" ? "loveCount" : "insightfulCount";
  for (let i = 0; i < postIds.length; i++) {
    const postId = postIds[i];
    // Per-post PRNG so the reactor set is identical on every run (idempotent seed).
    const prand = mulberry32(1000 + i);
    const reactorCount = 3 + Math.floor(prand() * 8);
    const shuffled = [...keys].sort(() => prand() - 0.5).slice(0, reactorCount);
    const counts: Record<string, number> = {};
    for (const rk of shuffled) {
      const userId = userIds.get(rk);
      if (!userId) continue;
      const type = reactionTypes[Math.floor(prand() * reactionTypes.length)];
      const res = await Reaction.updateOne(
        { postId, userId },
        { $setOnInsert: { postId, userId, type } },
        { upsert: true },
      );
      if (res.upsertedCount) counts[type] = (counts[type] ?? 0) + 1;
    }
    const inc: Record<string, number> = {};
    for (const [t, n] of Object.entries(counts)) inc[fieldFor(t)] = n;
    if (Object.keys(inc).length > 0) {
      await Post.updateOne({ _id: postId }, { $inc: inc });
    }
  }

  // Comments (per-post PRNG for idempotence)
  for (let i = 0; i < postIds.length; i++) {
    const postId = postIds[i];
    const prand = mulberry32(5000 + i);
    const commentCount = 1 + Math.floor(prand() * 3);
    let added = 0;
    for (let c = 0; c < commentCount; c++) {
      const seedKey = `comment:${i}:${c}`;
      const existing = await Comment.findOne({ seedKey }).select("_id").lean();
      if (existing) continue;
      const authorKey = keys[Math.floor(prand() * keys.length)];
      const authorId = userIds.get(authorKey);
      if (!authorId) continue;
      const createdAt = daysAgo(Math.max(0, POST_TEXTS[i].daysAgo - 1));
      await Comment.updateOne(
        { seedKey },
        {
          $setOnInsert: {
            seedKey,
            postId,
            authorId,
            content: COMMENT_TEXTS[Math.floor(prand() * COMMENT_TEXTS.length)],
            parentId: null,
            likeCount: Math.floor(prand() * 6),
            createdAt,
          },
        },
        { upsert: true },
      );
      added++;
    }
    if (added > 0) await Post.updateOne({ _id: postId }, { $inc: { commentCount: added } });
  }

  // One repost: Jordan reposts Maya's onboarding post (index 0)
  {
    const seedKey = "post:repost-jordan-maya";
    const originalId = postByIndex.get(0);
    const jordanId = userIds.get("jordan");
    const mayaId = userIds.get("maya");
    if (originalId && jordanId && mayaId) {
      const existing = await Post.findOne({ seedKey }).select("_id").lean();
      if (!existing) {
        const original = await Post.findById(originalId).lean();
        if (original) {
          await Post.updateOne(
            { seedKey },
            {
              $setOnInsert: {
                seedKey,
                authorId: mayaId,
                content: original.content,
                mediaKind: original.mediaKind,
                mediaHue: original.mediaHue,
                mediaTitle: original.mediaTitle,
                mediaSubtitle: original.mediaSubtitle,
                visibility: "public",
                likeCount: original.likeCount,
                celebrateCount: original.celebrateCount,
                supportCount: original.supportCount,
                loveCount: original.loveCount,
                insightfulCount: original.insightfulCount,
                commentCount: original.commentCount,
                viewCount: original.viewCount,
                repostOf: originalId,
                repostById: jordanId,
                createdAt: daysAgo(0),
              },
            },
            { upsert: true },
          );
          await Post.updateOne({ _id: originalId }, { $inc: { repostCount: 1 } });
        }
      }
    }
  }

  // Endorsements: seed counts on skills
  const endorsementPlan: [string, string, string][] = [
    ["maya", "alex", "Product Strategy"],
    ["maya", "priya", "Analytics"],
    ["maya", "jordan", "Roadmapping"],
    ["alex", "raj", "TypeScript"],
    ["alex", "maya", "System Design"],
    ["alex", "david", "API Design"],
    ["priya", "nina", "Machine Learning"],
    ["priya", "yuki", "SQL"],
    ["priya", "lena", "Experimentation"],
    ["jordan", "grace", "Team Leadership"],
    ["sofia", "chloe", "Brand Identity"],
    ["marcus", "aisha", "Growth Marketing"],
    ["david", "omar", "Kubernetes"],
    ["lena", "emma", "UX Research"],
    ["tom", "lucas", "React"],
    ["nina", "priya", "MLOps"],
    ["sam", "alex", "Technical Writing"],
    ["grace", "jordan", "Hiring"],
    ["omar", "david", "Application Security"],
    ["emma", "sofia", "Product Design"],
    ["raj", "alex", "Node.js"],
    ["chloe", "sofia", "UX Writing"],
    ["ben", "tom", "Test Automation"],
    ["yuki", "priya", "Data Visualization"],
    ["lucas", "tom", "React Native"],
    ["fatima", "grace", "Financial Planning"],
    ["noah", "maya", "AI Product Management"],
  ];
  for (const [targetKey, endorserKey, skillName] of endorsementPlan) {
    const targetUserId = userIds.get(targetKey);
    const endorserId = userIds.get(endorserKey);
    if (!targetUserId || !endorserId) continue;
    const res = await Endorsement.updateOne(
      { targetUserId, endorserId, skillName },
      { $setOnInsert: { targetUserId, endorserId, skillName } },
      { upsert: true },
    );
    if (res.upsertedCount) {
      await User.updateOne(
        { _id: targetUserId, "skills.name": skillName },
        { $inc: { "skills.$.endorsements": 1 } },
      );
    }
  }

  // Conversations + messages
  const convPlan: [string, string, string[]][] = [
    ["maya", "alex", ["Hi Alex — loved your post on indexes. We just did the same migration.", "Thanks Maya! Happy to share the query plans if useful.", "Yes please. Also, are you speaking at any events this fall?"]],
    ["maya", "priya", ["Priya, your evaluation post sparked a great debate on our team.", "Ha — glad it landed. The leakage story still keeps me up at night.", "Same. We are borrowing your harness checklist for our next launch."]],
    ["alex", "raj", ["Raj, your idempotency post is now required reading on my team.", "Appreciate that! The jittered retries part took us three incidents to learn.", "Worth every incident. Shipping you a coffee via this simulated message."]],
    ["priya", "lena", ["Lena, the diary study findings were brilliant.", "Thank you! The paper scraps detail changed our whole roadmap.", "As it should. Presenting it to leadership next week."]],
  ];
  for (const [a, b, texts] of convPlan) {
    const aId = userIds.get(a);
    const bId = userIds.get(b);
    if (!aId || !bId) continue;
    const key = participantKey(String(aId), String(bId));
    const seedKey = `conv:${key}`;
    await Conversation.updateOne(
      { participantKey: key },
      {
        $setOnInsert: {
          seedKey,
          participants: [aId, bId],
          participantKey: key,
          lastMessage: texts[texts.length - 1],
          lastMessageAt: daysAgo(1),
          lastSenderId: texts.length % 2 === 0 ? aId : bId,
        },
      },
      { upsert: true },
    );
    const conv = await Conversation.findOne({ participantKey: key }).select("_id").lean();
    if (!conv) continue;
    for (let i = 0; i < texts.length; i++) {
      const mSeed = `msg:${key}:${i}`;
      const senderId = i % 2 === 0 ? aId : bId;
      await Message.updateOne(
        { seedKey: mSeed },
        {
          $setOnInsert: {
            seedKey: mSeed,
            conversationId: conv._id,
            senderId,
            content: texts[i],
            read: true,
            createdAt: daysAgo(2 - i * 0.1),
          },
        },
        { upsert: true },
      );
    }
  }

  // Job applications + saved jobs for demo users
  const appPlan: [string, string][] = [
    ["alex", "cc-swe"],
    ["maya", "nw-pm"],
    ["priya", "hh-ds"],
    ["sofia", "sl-brand"],
  ];
  for (const [userKey, jobKey] of appPlan) {
    const userId = userIds.get(userKey);
    const jobId = jobIds.get(jobKey);
    if (!userId || !jobId) continue;
    await JobApplication.updateOne(
      { userId, jobId },
      { $setOnInsert: { userId, jobId, coverNote: "Excited to apply — simulated application from the ProfBridge demo seed.", status: "submitted" } },
      { upsert: true },
    );
  }
  const savedPlan: [string, string][] = [
    ["alex", "cc-ai-pm"],
    ["maya", "nw-designer"],
    ["priya", "ma-analyst"],
    ["sofia", "sl-frontend"],
    ["marcus", "bs-growth"],
  ];
  for (const [userKey, jobKey] of savedPlan) {
    const userId = userIds.get(userKey);
    const jobId = jobIds.get(jobKey);
    if (!userId || !jobId) continue;
    await SavedJob.updateOne({ userId, jobId }, { $setOnInsert: { userId, jobId } }, { upsert: true });
  }

  // Notifications for demo users
  const notifPlan: { user: string; kind: string; actor: string | null; title: string; body: string; link: string; daysAgo: number }[] = [
    { user: "maya", kind: "connection_request", actor: "sofia", title: "Sofia Marino wants to connect", body: "Sofia sent you a connection invitation.", link: "/mynetwork", daysAgo: 1 },
    { user: "maya", kind: "post_reaction", actor: "alex", title: "Alex Rivera reacted to your post", body: "Reaction: like", link: "/post", daysAgo: 2 },
    { user: "maya", kind: "endorsement", actor: "jordan", title: "Jordan Ellis endorsed you for Roadmapping", body: "Your skill \"Roadmapping\" received a new endorsement.", link: "/profile", daysAgo: 3 },
    { user: "alex", kind: "post_comment", actor: "raj", title: "Raj Mehta commented on your post", body: "Strongly agree. The boring fundamentals beat the shiny features every time.", link: "/post", daysAgo: 1 },
    { user: "alex", kind: "job_match", actor: null, title: "New job match: Senior Software Engineer, Ingestion", body: "92% match based on your skills.", link: "/jobs", daysAgo: 2 },
    { user: "priya", kind: "connection_accepted", actor: "lena", title: "Lena Hoffmann accepted your invitation", body: "You are now connected.", link: "/profile", daysAgo: 4 },
    { user: "priya", kind: "message", actor: "lena", title: "Lena Hoffmann sent you a message", body: "Thank you! The paper scraps detail changed our whole roadmap.", link: "/messaging", daysAgo: 1 },
  ];
  for (let i = 0; i < notifPlan.length; i++) {
    const n = notifPlan[i];
    const userId = userIds.get(n.user);
    if (!userId) continue;
    const seedKey = `notif:${i}`;
    const actorId = n.actor ? userIds.get(n.actor) ?? null : null;
    let link = n.link;
    if (link === "/post" && postByIndex.get(0)) link = `/post/${postByIndex.get(0)}`;
    if (link === "/profile" && actorId) link = `/profile/${actorId}`;
    if (link === "/profile" && userId) link = `/profile/${userId}`;
    await Notification.updateOne(
      { seedKey },
      {
        $setOnInsert: {
          seedKey,
          userId,
          kind: n.kind,
          actorId,
          title: n.title,
          body: n.body,
          link,
          read: false,
          createdAt: daysAgo(n.daysAgo),
        },
      },
      { upsert: true },
    );
  }

  // Post views for creator analytics (Maya's posts viewed by others over last 14 days)
  const mayaId = userIds.get("maya");
  if (mayaId) {
    const mayaPosts = await Post.find({ authorId: mayaId, repostOf: null }).select("_id viewCount").lean();
    for (let pi = 0; pi < mayaPosts.length; pi++) {
      const post = mayaPosts[pi];
      const prand = mulberry32(9000 + pi);
      let addedViews = 0;
      for (let d = 0; d < 14; d++) {
        const day = new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const viewers = keys.filter((k) => k !== "maya").slice(0, 3 + Math.floor(prand() * 6));
        for (const vk of viewers) {
          const viewerId = userIds.get(vk);
          if (!viewerId) continue;
          try {
            const res = await PostView.updateOne(
              { postId: post._id, viewerId, day },
              { $setOnInsert: { postId: post._id, viewerId, day } },
              { upsert: true },
            );
            if (res.upsertedCount) addedViews++;
          } catch {
            // duplicate — ignore
          }
        }
      }
      if (addedViews > 0) {
        await Post.updateOne({ _id: post._id }, { $inc: { viewCount: addedViews } });
      }
    }
  }

  // Counts
  const counts: [string, number][] = [
    ["users", await User.countDocuments({})],
    ["companies", await Company.countDocuments({})],
    ["posts", await Post.countDocuments({})],
    ["reactions", await Reaction.countDocuments({})],
    ["comments", await Comment.countDocuments({})],
    ["connections", await Connection.countDocuments({})],
    ["companyFollows", await CompanyFollow.countDocuments({})],
    ["jobs", await Job.countDocuments({})],
    ["jobApplications", await JobApplication.countDocuments({})],
    ["savedJobs", await SavedJob.countDocuments({})],
    ["conversations", await Conversation.countDocuments({})],
    ["messages", await Message.countDocuments({})],
    ["notifications", await Notification.countDocuments({})],
    ["endorsements", await Endorsement.countDocuments({})],
    ["postViews", await PostView.countDocuments({})],
    ["commentLikes", await CommentLike.countDocuments({})],
  ];
  console.log("\nSeed complete — counts:");
  for (const [label, n] of counts) console.log(`  ${label}: ${n}`);
  console.log(`\nDemo accounts (password ${DEMO_PASSWORD}):`);
  console.log("  maya@profbridge.example.test  — Maya Chen, Product Lead");
  console.log("  alex@profbridge.example.test  — Alex Rivera, Senior Engineer");
  console.log("  priya@profbridge.example.test — Priya Nair, Data Scientist");
  console.log("  All 22 seeded professionals share the same demo password.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
