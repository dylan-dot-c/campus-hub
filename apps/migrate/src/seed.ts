// Seed script: creates the demo user and starter data.
// Safe to re-run: every row is upserted by a fixed id.
// Run via: pnpm db:seed

import { randomBytes, scryptSync } from "node:crypto";
import { prisma } from "@project/db";

// CUNY senior colleges, then community colleges
const colleges = [
  { id: "baruch", name: "Baruch College", borough: "Manhattan" },
  { id: "brooklyn", name: "Brooklyn College", borough: "Brooklyn" },
  { id: "ccny", name: "The City College of New York", borough: "Manhattan" },
  { id: "csi", name: "College of Staten Island", borough: "Staten Island" },
  { id: "hunter", name: "Hunter College", borough: "Manhattan" },
  { id: "john-jay", name: "John Jay College of Criminal Justice", borough: "Manhattan" },
  { id: "lehman", name: "Lehman College", borough: "Bronx" },
  { id: "medgar-evers", name: "Medgar Evers College", borough: "Brooklyn" },
  { id: "city-tech", name: "New York City College of Technology", borough: "Brooklyn" },
  { id: "queens", name: "Queens College", borough: "Queens" },
  { id: "york", name: "York College", borough: "Queens" },
  { id: "bmcc", name: "Borough of Manhattan Community College", borough: "Manhattan" },
  { id: "bronx-cc", name: "Bronx Community College", borough: "Bronx" },
  { id: "guttman", name: "Stella and Charles Guttman Community College", borough: "Manhattan" },
  { id: "hostos", name: "Hostos Community College", borough: "Bronx" },
  { id: "kingsborough", name: "Kingsborough Community College", borough: "Brooklyn" },
  { id: "laguardia", name: "LaGuardia Community College", borough: "Queens" },
  { id: "queensborough", name: "Queensborough Community College", borough: "Queens" },
];

// sign in at /auth/login as jane.doe@qc.cuny.edu / demo-password
const students = [
  { id: "demo-user", name: "Jane Doe", email: "jane.doe@qc.cuny.edu", password: "demo-password", collegeId: "queens" },
  { id: "seed-marcus", name: "Marcus Lee", email: "marcus.lee@baruch.cuny.edu", password: "password123", collegeId: "baruch" },
  { id: "seed-priya", name: "Priya Shah", email: "priya.shah@lehman.cuny.edu", password: "password123", collegeId: "lehman" },
];

const daysAgo = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

// Jane gets none, so her /posts page still shows the empty state.
const posts = [
  {
    id: "seed-post-marcus-1",
    studentId: "seed-marcus",
    title: "Where do I pick up my student ID?",
    content: "First week at Baruch and I still don't have my ID card. Is it the Newman Vertical Campus or somewhere else?",
    createdAt: daysAgo(4, 10),
  },
  {
    id: "seed-post-priya-1",
    studentId: "seed-priya",
    title: "Tip: CUNYfirst shopping cart",
    content: "Add classes to your shopping cart before your enrollment date opens. When it does, you can enroll in all of them in one click.",
    createdAt: daysAgo(3, 14),
  },
  {
    id: "seed-post-marcus-2",
    studentId: "seed-marcus",
    title: "Is the math placement test a big deal?",
    content: "My advisor said I might need to take it. Does it decide which calc class I can register for?",
    createdAt: daysAgo(2, 9),
  },
  {
    id: "seed-post-priya-2",
    studentId: "seed-priya",
    title: "Free tutoring is worth it",
    content: "The tutoring center helped me with my first chem lab report. Book a slot early in the week, they fill up before midterms.",
    createdAt: daysAgo(1, 16),
  },
  {
    id: "seed-post-marcus-3",
    studentId: "seed-marcus",
    title: "Anyone figured out the OMNY student discount?",
    content: "Commuting from Queens every day adds up. Is there a reduced fare for full-time students or is that only for high school?",
    createdAt: daysAgo(0, 8),
  },
];

// Nobody likes their own post here, so every like shows up on someone else's feed.
const likes = [
  { studentId: "demo-user", postId: "seed-post-marcus-1" },
  { studentId: "demo-user", postId: "seed-post-priya-1" },
  { studentId: "demo-user", postId: "seed-post-marcus-3" },
  { studentId: "seed-priya", postId: "seed-post-marcus-1" },
  { studentId: "seed-priya", postId: "seed-post-marcus-3" },
  { studentId: "seed-marcus", postId: "seed-post-priya-1" },
  { studentId: "seed-marcus", postId: "seed-post-priya-2" },
];

// Each comment is a few hours after its post, so "oldest first" is visible.
// seed-post-marcus-3 gets none: it is from this morning, and a later time could be in the future.
const comments = [
  {
    id: "seed-comment-1",
    studentId: "seed-priya",
    postId: "seed-post-marcus-1",
    content: "I'm at Lehman, but ours was at Public Safety. Ask at the info desk in the lobby.",
    createdAt: daysAgo(4, 12),
  },
  {
    id: "seed-comment-2",
    studentId: "demo-user",
    postId: "seed-post-marcus-1",
    content: "Same question at Queens. Check your CUNY email first, they sent us a link to upload a photo before pickup.",
    createdAt: daysAgo(4, 15),
  },
  {
    id: "seed-comment-3",
    studentId: "demo-user",
    postId: "seed-post-marcus-2",
    content: "It only places you in the right math class. Review some algebra the night before and you'll be fine.",
    createdAt: daysAgo(2, 11),
  },
  {
    id: "seed-comment-4",
    studentId: "seed-marcus",
    postId: "seed-post-priya-2",
    content: "Good call, booking a slot for my econ problem set.",
    createdAt: daysAgo(1, 18),
  },
];

// same "salt:hash" scrypt format as packages/domain — the seed can't import
// domain (web-only, ADR-0009)
function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

async function main() {
  for (const { id, ...data } of colleges) {
    await prisma.college.upsert({ where: { id }, update: data, create: { id, ...data } });
  }
  console.log(`seed: ${colleges.length} CUNY colleges`);

  for (const { id, name, email, password, collegeId } of students) {
    await prisma.student.upsert({
      where: { id },
      update: {},
      create: { id, email, passwordHash: hashPassword(password) },
    });
    // name and collegeId in update too, so re-running fixes existing profiles
    await prisma.profile.upsert({
      where: { studentId: id },
      update: { name, collegeId },
      create: { studentId: id, name, collegeId },
    });
  }
  console.log(`seed: ${students.length} students with profiles (${students.map((s) => s.email).join(", ")})`);

  for (const { id, ...data } of posts) {
    await prisma.post.upsert({ where: { id }, update: data, create: { id, ...data } });
  }
  console.log(`seed: ${posts.length} posts (Marcus 3, Priya 2, Jane 0)`);

  // a like has no id of its own; (studentId, postId) is its key
  for (const like of likes) {
    await prisma.like.upsert({ where: { studentId_postId: like }, update: {}, create: like });
  }
  console.log(`seed: ${likes.length} likes`);

  for (const { id, ...data } of comments) {
    await prisma.comment.upsert({ where: { id }, update: data, create: { id, ...data } });
  }
  console.log(`seed: ${comments.length} comments`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
