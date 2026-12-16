// Creates the tables and fills them with a made-up company for the demo.
//   npm run seed              first run, stops if there is already data
//   npm run seed -- --reset   deletes everything and starts again
import { readFileSync } from "node:fs";
import pg from "pg";
import { hashPassword } from "../lib/password.ts";

const { DATABASE_URL, SEED_PASSWORD } = process.env;
if (!DATABASE_URL || !SEED_PASSWORD) {
  console.error("Set DATABASE_URL and SEED_PASSWORD first. See README.md.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();

const exists = (await client.query("select to_regclass('public.users') as name")).rows[0].name;
if (exists && !process.argv.includes("--reset")) {
  console.error("The database already has data. Run `npm run seed -- --reset` to delete it and start again.");
  await client.end();
  process.exit(1);
}

const STANDARDS: [string, string, string[]][] = [
  ["Quality of work", "Work is correct, complete and tested.", [
    "Work is often wrong and others have to redo it.",
    "Needs regular corrections before work can be used.",
    "Work is correct with minor fixes.",
    "Work is right the first time and well checked.",
    "Work sets the example that others follow.",
  ]],
  ["Meeting deadlines", "Delivers agreed work on time and warns early.", [
    "Misses most deadlines without warning.",
    "Misses some deadlines and warns late.",
    "Meets most deadlines and warns when one is at risk.",
    "Meets deadlines and plans around problems.",
    "Delivers early and helps others deliver on time.",
  ]],
  ["Teamwork", "Shares knowledge and supports colleagues.", [
    "Refuses to help or blocks other people's work.",
    "Helps only when a manager asks.",
    "Works well with others on shared tasks.",
    "Offers help and shares knowledge without being asked.",
    "Makes the whole team better at its work.",
  ]],
  ["Communication", "Explains work clearly to the people who need it.", [
    "Leaves others without information they need.",
    "Updates are late or hard to follow.",
    "Gives clear updates when asked.",
    "Gives clear updates without being asked.",
    "Explains hard topics so that anyone can act on them.",
  ]],
  ["Problem solving", "Finds causes and fixes them.", [
    "Passes every problem to someone else.",
    "Solves simple problems with help.",
    "Solves everyday problems alone.",
    "Solves hard problems and explains the cause.",
    "Prevents problems before they happen.",
  ]],
];

type Person = {
  name: string;
  title: string;
  status: "draft" | "submitted" | "finalised";
  scores?: number[];
  summary?: string;
  incidents: ["positive" | "negative", string, number, string][];
};

// Three managers with three rating habits: varied, lenient and all in the middle.
const TEAMS: { manager: string; title: string; department: string; people: Person[] }[] = [
  {
    manager: "Sana Malik", title: "Engineering Manager", department: "Engineering",
    people: [
      { name: "Ali Raza", title: "Backend Developer", status: "finalised", scores: [4, 5, 3, 3, 4],
        summary: "Ali delivered the payments work early and kept it stable. The next step is sharing more of what he knows with the team.",
        incidents: [
          ["positive", "2026-02-11", 2, "Delivered the payments service four days early with full test coverage."],
          ["negative", "2026-06-03", 4, "Changed an API without telling the mobile team, which broke their build for a day."],
          ["positive", "2026-09-18", 5, "Traced a slow report to a missing index and cut its load time from 40 seconds to 2."],
        ] },
      { name: "Hira Khan", title: "QA Engineer", status: "submitted", scores: [5, 4, 4, 4, 3],
        summary: "Hira raised the quality of every release this year and is the person the team asks about testing.",
        incidents: [
          ["positive", "2026-03-22", 1, "Found a rounding error in invoices before the release went to customers."],
          ["positive", "2026-08-05", 3, "Ran two sessions that taught the developers to write better test cases."],
        ] },
      { name: "Usman Tariq", title: "Frontend Developer", status: "submitted", scores: [3, 2, 4, 3, 2],
        summary: "Usman is a supportive teammate. Deadlines slipped in three sprints, so we agreed on smaller tasks and weekly check-ins.",
        incidents: [
          ["negative", "2026-04-14", 2, "Told the team on the due date that the dashboard work was two weeks behind."],
          ["positive", "2026-07-09", 3, "Stayed back to help the new intern set up the project and finish a first task."],
        ] },
      { name: "Maryam Javed", title: "DevOps Engineer", status: "draft",
        incidents: [
          ["positive", "2026-05-27", 5, "Restored the production database within 20 minutes of a failed update."],
          ["negative", "2026-10-12", 4, "Did not announce planned downtime, so support had no answer for customers."],
        ] },
      { name: "Bilal Ahmed", title: "Junior Developer", status: "draft", incidents: [] },
    ],
  },
  {
    manager: "Kamran Sheikh", title: "Sales Manager", department: "Sales",
    people: [
      { name: "Zainab Noor", title: "Sales Executive", status: "submitted", scores: [5, 5, 5, 5, 5],
        summary: "Zainab had an excellent year in every way and I am very happy with her.", incidents: [] },
      { name: "Fahad Iqbal", title: "Account Manager", status: "submitted", scores: [5, 5, 5, 5, 5],
        summary: "Fahad is a great member of the team and customers like him.",
        incidents: [["negative", "2026-05-19", 2, "Sent a client proposal three days after the agreed date."]] },
      { name: "Noor Fatima", title: "Sales Executive", status: "submitted", scores: [4, 5, 4, 5, 4],
        summary: "Noor met the yearly target and handled two difficult renewals well.",
        incidents: [["positive", "2026-08-30", 4, "Kept a client who planned to leave by explaining the new pricing in person."]] },
    ],
  },
  {
    manager: "Adeel Butt", title: "Support Lead", department: "Customer Support",
    people: [
      { name: "Hamza Yousaf", title: "Support Agent", status: "submitted", scores: [3, 3, 3, 3, 3],
        summary: "Hamza did what was expected of the role during the year.",
        incidents: [["positive", "2026-03-08", 5, "Wrote a guide that cut repeated password tickets by half."]] },
      { name: "Iqra Saleem", title: "Support Agent", status: "submitted", scores: [3, 3, 4, 3, 3],
        summary: "Iqra did what was expected and works well with the others.",
        incidents: [["positive", "2026-06-21", 3, "Covered a colleague's shift for a week during a family emergency."]] },
      { name: "Danish Ali", title: "Support Agent", status: "submitted", scores: [3, 3, 3, 3, 2],
        summary: "Danish did what was expected of the role during the year.",
        incidents: [["negative", "2026-09-02", 1, "Closed eleven tickets without solving them, and customers opened them again."]] },
    ],
  },
];

const email = (name: string) => `${name.toLowerCase().replace(" ", ".")}@hrish.test`;

async function addUser(name: string, role: string, title: string, department: string, managerId: number | null = null) {
  const { rows } = await client.query(
    `insert into users (name, email, password_hash, role, job_title, department, manager_id)
     values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [name, email(name), hashPassword(SEED_PASSWORD!), role, title, department, managerId],
  );
  return rows[0].id as number;
}

try {
  await client.query("begin");
  await client.query("drop table if exists ratings, reviews, incidents, cycles, standards, users cascade");
  await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));

  for (const standard of STANDARDS) {
    await client.query("insert into standards (name, description, anchors) values ($1, $2, $3)", standard);
  }
  const hrId = await addUser("Ayesha Siddiqui", "hr", "HR Manager", "Human Resources");
  const cycle = await client.query(
    "insert into cycles (name, starts_on, ends_on) values ('2026 Annual Review', '2026-01-01', '2026-12-31') returning id",
  );

  for (const team of TEAMS) {
    const managerId = await addUser(team.manager, "manager", team.title, team.department);
    for (const person of team.people) {
      const personId = await addUser(person.name, "employee", person.title, team.department, managerId);
      for (const [kind, date, standardId, description] of person.incidents) {
        await client.query(
          `insert into incidents (employee_id, author_id, standard_id, kind, happened_on, description)
           values ($1, $2, $3, $4, $5, $6)`,
          [personId, managerId, standardId, kind, date, description],
        );
      }
      const finalised = person.status === "finalised";
      const review = await client.query(
        `insert into reviews (cycle_id, employee_id, manager_id, status, summary, finalised_by, finalised_at)
         values ($1, $2, $3, $4, $5, $6, $7) returning id`,
        [cycle.rows[0].id, personId, managerId, person.status, person.summary ?? "", finalised ? hrId : null, finalised ? new Date() : null],
      );
      for (const [index, score] of (person.scores ?? []).entries()) {
        const reason = score === 5 ? "Consistently above what the role asks for." : "";
        await client.query("insert into ratings (review_id, standard_id, score, reason) values ($1, $2, $3, $4)", [review.rows[0].id, index + 1, score, reason]);
      }
    }
  }
  await client.query("commit");
  console.log("Database ready. Sign in with any of these and your SEED_PASSWORD:");
  for (const name of ["Ayesha Siddiqui", "Sana Malik", "Ali Raza"]) console.log(`  ${email(name)}`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}
