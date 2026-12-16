import "server-only";
import { query } from "./db";
import type { Cycle, Incident, Rating, ReviewDetail, ReviewRow, Standard, User } from "./types";

// The incident count covers the review's own cycle only, so last year's log
// does not count as evidence for this year's scores.
const REVIEW_COLUMNS = `
  r.id, r.cycle_id, r.employee_id, e.name as employee, e.job_title, e.department,
  r.manager_id, m.name as manager, m.job_title as manager_title, r.status,
  array(select score from ratings where review_id = r.id order by standard_id) as scores,
  (select count(*)::int from incidents i
    where i.employee_id = r.employee_id and i.happened_on between c.starts_on and c.ends_on) as incident_count`;

const REVIEW_TABLES = `
  from reviews r
  join cycles c on c.id = r.cycle_id
  join users e on e.id = r.employee_id
  join users m on m.id = r.manager_id`;

// The open cycle, or the latest one when none is open.
export async function currentCycle() {
  const [cycle] = await query<Cycle>("select * from cycles order by status = 'open' desc, ends_on desc limit 1");
  return cycle;
}

export function allCycles() {
  return query<Cycle & { total: number; finalised: number; submitted: number }>(
    `select c.*, count(r.id)::int as total,
            count(*) filter (where r.status = 'finalised')::int as finalised,
            count(*) filter (where r.status = 'submitted')::int as submitted
     from cycles c left join reviews r on r.cycle_id = c.id
     group by c.id order by c.ends_on desc`,
  );
}

export function cycleReviews(cycleId: number) {
  return query<ReviewRow>(`select ${REVIEW_COLUMNS} ${REVIEW_TABLES} where r.cycle_id = $1 order by m.name, e.name`, [
    cycleId,
  ]);
}

export async function reviewById(id: number) {
  const [review] = await query<ReviewDetail>(
    `select ${REVIEW_COLUMNS}, c.name as cycle, c.status as cycle_status, c.starts_on, c.ends_on,
            r.summary, r.hr_note, h.name as finalised_by, r.finalised_at, r.employee_comment, r.acknowledged_at
     ${REVIEW_TABLES} left join users h on h.id = r.finalised_by
     where r.id = $1`,
    [id],
  );
  return review;
}

export function finalisedReviewsOf(employeeId: number) {
  return query<ReviewRow & { cycle: string; acknowledged_at: Date | null }>(
    `select ${REVIEW_COLUMNS}, c.name as cycle, r.acknowledged_at ${REVIEW_TABLES}
     where r.employee_id = $1 and r.status = 'finalised' order by c.ends_on desc`,
    [employeeId],
  );
}

export function ratingsOf(reviewId: number) {
  return query<Rating>(
    "select standard_id, score, reason, manager_score, adjust_reason from ratings where review_id = $1 order by standard_id",
    [reviewId],
  );
}

// Ratings of every review that has left the manager, for the live page and the graphs.
export function sentRatings(cycleId: number) {
  return query<Rating & { review_id: number; standard: string }>(
    `select t.review_id, t.standard_id, t.score, t.reason, t.manager_score, t.adjust_reason, s.name as standard
     from ratings t join reviews r on r.id = t.review_id join standards s on s.id = t.standard_id
     where r.cycle_id = $1 and r.status <> 'draft' order by t.standard_id`,
    [cycleId],
  );
}

export function allStandards() {
  return query<Standard>("select * from standards order by id");
}

export function incidentsOf(employeeId: number, from = "-infinity", to = "infinity") {
  return query<Incident>(
    `select i.id, i.kind, i.happened_on, i.description, s.name as standard, a.name as author
     from incidents i join users a on a.id = i.author_id left join standards s on s.id = i.standard_id
     where i.employee_id = $1 and i.happened_on between $2::date and $3::date
     order by i.happened_on desc, i.id desc`,
    [employeeId, from, to],
  );
}

export function allPeople() {
  return query<User & { manager: string | null }>(
    `select u.id, u.name, u.email, u.role, u.job_title, u.department, u.manager_id, m.name as manager
     from users u left join users m on m.id = u.manager_id
     order by case u.role when 'hr' then 1 when 'manager' then 2 else 3 end, u.name`,
  );
}

export async function lineManagerOf(employeeId: number) {
  const [manager] = await query<Pick<User, "name" | "job_title">>(
    "select m.name, m.job_title from users e join users m on m.id = e.manager_id where e.id = $1",
    [employeeId],
  );
  return manager;
}

export async function teamMember(employeeId: number, managerId: number) {
  const [person] = await query<User>(
    "select id, name, email, role, job_title, department, manager_id from users where id = $1 and manager_id = $2",
    [employeeId, managerId],
  );
  return person;
}
