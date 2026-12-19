# HR-ish

A performance review app for the Human Resource Management semester project
(BS Software Engineering, 7th semester). Try it at https://hr-ish.vercel.app.

## The HR problem

Many companies appraise people once a year. Managers rate vague traits from
memory, so recent events count too much and each manager uses a different idea
of "good". This leads to the rater errors covered in **Chapter 9, Performance
Management and Appraisal**: unclear standards, halo effect, central tendency,
and leniency or strictness.

| Problem in Chapter 9 | What HR-ish does |
| --- | --- |
| Unclear standards | Every score from 1 to 5 has a written description, and standards lock while a cycle is open |
| Only recent events are remembered | Managers keep a critical incident log all year, shown beside the review form |
| Feedback comes late | Employees see each incident as soon as it is saved |
| Central tendency, leniency, strictness, halo effect | The app checks each manager's scores and shows a flag when it finds a pattern |
| Biased supervisor ratings | HR reads every review and finalises it or returns it. Flagged reviews need a written reason |

The flags never change a score. A person makes every decision.

On the **Live rating** page HR taps new scores and sees the average, the dots and
the flags change at once. Saving needs a written reason. The manager's own score
is kept, and the employee is told that HR adjusted it.

## Who uses it

| Role | Screens |
| --- | --- |
| HR | Overview with graphs, live rating, review decisions, standards, people, cycles |
| Manager | Team list, incident log, review form |
| Employee | Feedback during the year, final review, response |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. You do not need to
install a database.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the two empty values.
3. Run `npm run dev`. It starts the local database, adds the demo data the first
   time, and starts the app. Leave that window open.
4. Open http://localhost:3000 and click a role. No password is needed.

Every other demo person can sign in with their email and the `SEED_PASSWORD` you
chose. The buttons use these accounts:

| Role | Demo email |
| --- | --- |
| HR | ayesha.siddiqui@hrish.test |
| Manager | sana.malik@hrish.test |
| Employee | ali.raza@hrish.test |

`npm run seed -- --reset` deletes everything and restores the demo data. Run it
in a second window, while the app is running, before a presentation. All people in the demo data are made up.

## Put it online with Vercel

1. In Vercel, import this repository.
2. In the project's Storage tab, add a **Neon** Postgres database. This sets
   `DATABASE_URL` for you.
3. In Settings, add an environment variable called `SESSION_SECRET`. The
   command that creates one is in `.env.example`.
4. Copy the Neon connection string into `DATABASE_URL` in your `.env.local`, run
   `npm run seed`, then change `DATABASE_URL` back to the local one.
5. Redeploy.

Anyone with the link can click a role and change the demo data, including as HR.
Do not enter real people. To undo changes, run `npm run seed -- --reset` against
the online database.

## Where things are

| Path | What it holds |
| --- | --- |
| `app/(app)/` | One folder per screen, inside the shared menu |
| `app/login/` | The sign-in screen |
| `app/actions.ts` | Everything that changes data, with its permission checks |
| `lib/bias.ts` | The rules that find rater errors |
| `lib/data.ts` | Every database read |
| `lib/auth.ts` | Login sessions and role checks |
| `db/schema.sql` | The database tables |
| `components/` | Shared interface parts |
| `app/globals.css` | The theme colours and animations. `DESIGN.md` explains the choices |

Before you push, run `npm test`, `npm run typecheck` and `npm run lint`.

## Built with

Next.js, React, Tailwind CSS, Lucide icons and PostgreSQL. [IceHrm](https://github.com/gamonoid/icehrm)
was looked at as an example of an HR system. None of its code is used here.
