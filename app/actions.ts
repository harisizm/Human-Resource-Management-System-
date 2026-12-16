"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, HOME, requireRole, startSession } from "@/lib/auth";
import { findFlags } from "@/lib/bias";
import { allStandards, cycleReviews, reviewById, teamMember } from "@/lib/data";
import { query, transaction } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password";
import type { FormState, Role } from "@/lib/types";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isDuplicate = (error: unknown) => (error as { code?: string }).code === "23505";

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const [user] = await query<{ id: number; role: Role; password_hash: string }>(
    "select id, role, password_hash from users where email = $1",
    [text(form, "email").toLowerCase()],
  );
  if (!user || !checkPassword(String(form.get("password") ?? ""), user.password_hash)) {
    return { error: "That email and password do not match. Check both and try again." };
  }
  await startSession(user.id);
  redirect(HOME[user.role]);
}

const DEMO_ACCOUNTS: Record<string, string> = {
  hr: "ayesha.siddiqui@hrish.test",
  manager: "sana.malik@hrish.test",
  employee: "ali.raza@hrish.test",
};

// This is a demo with made-up people, so one click signs in as a sample person
// with no password. Remove this before storing anyone's real reviews.
export async function demoLogin(_: FormState, form: FormData): Promise<FormState> {
  const [user] = await query<{ id: number; role: Role }>("select id, role from users where email = $1", [
    DEMO_ACCOUNTS[text(form, "role")] ?? "",
  ]);
  if (!user) return { error: "The demo data is missing. Run the seed script first." };
  await startSession(user.id);
  redirect(HOME[user.role]);
}

export async function logout() {
  await endSession();
  redirect("/login");
}

// ---- Manager ---------------------------------------------------------------

export async function logIncident(employeeId: number, _: FormState, form: FormData): Promise<FormState> {
  const manager = await requireRole("manager");
  if (!(await teamMember(employeeId, manager.id))) return { error: "This person is not on your team." };

  const kind = text(form, "kind");
  const happenedOn = text(form, "happened_on");
  const description = text(form, "description");
  if (kind !== "positive" && kind !== "negative") return { error: "Choose whether the behaviour was effective or not." };
  if (!isDate(happenedOn)) return { error: "Enter the date it happened." };
  if (description.length < 15) return { error: "Describe what happened in a full sentence." };

  // A day of slack covers managers whose local date is ahead of the server's.
  if (Date.parse(happenedOn) > Date.now() + 24 * 60 * 60 * 1000) return { error: "The date cannot be in the future." };

  await query(
    `insert into incidents (employee_id, author_id, standard_id, kind, happened_on, description)
     values ($1, $2, $3, $4, $5, $6)`,
    [employeeId, manager.id, Number(form.get("standard_id")) || null, kind, happenedOn, description],
  );
  revalidatePath("/", "layout");
  return { ok: "Incident saved." };
}

export async function saveReview(reviewId: number, _: FormState, form: FormData): Promise<FormState> {
  const manager = await requireRole("manager");
  const review = await reviewById(reviewId);
  if (!review || review.manager_id !== manager.id) return { error: "This review is not yours." };
  if (review.status !== "draft" || review.cycle_status !== "open") return { error: "This review can no longer be edited." };

  const submitting = form.get("intent") === "submit";
  const summary = text(form, "summary");
  const ratings = (await allStandards())
    .filter((standard) => standard.active)
    .map((standard) => ({
      id: standard.id,
      score: Number(form.get(`score_${standard.id}`)),
      reason: text(form, `reason_${standard.id}`),
    }));

  if (ratings.some(({ score }) => !Number.isInteger(score) || score < 0 || score > 5)) {
    return { error: "Scores must be from 1 to 5." };
  }
  if (submitting) {
    if (ratings.some(({ score }) => score === 0)) return { error: "Score every standard before you submit." };
    if (ratings.some(({ score, reason }) => (score === 1 || score === 5) && !reason)) {
      return { error: "Give a reason for every score of 1 or 5." };
    }
    if (summary.length < 20) return { error: "Write a short summary for the employee." };
  }

  const saved = await transaction(async (client) => {
    // Checking the status again in the update stops two open tabs from
    // changing a review that has already gone to HR.
    const updated = await client.query("update reviews set summary = $1, status = $2 where id = $3 and status = 'draft'", [
      summary,
      submitting ? "submitted" : "draft",
      reviewId,
    ]);
    if (updated.rowCount === 0) return false;
    await client.query("delete from ratings where review_id = $1", [reviewId]);
    for (const { id, score, reason } of ratings) {
      if (score > 0) await client.query("insert into ratings (review_id, standard_id, score, reason) values ($1, $2, $3, $4)", [reviewId, id, score, reason]);
    }
    return true;
  });
  if (!saved) return { error: "This review can no longer be edited." };

  revalidatePath("/", "layout");
  return { ok: submitting ? "Sent to HR." : "Draft saved." };
}

// ---- HR --------------------------------------------------------------------

export async function decideReview(reviewId: number, _: FormState, form: FormData): Promise<FormState> {
  const hr = await requireRole("hr");
  const review = await reviewById(reviewId);
  if (!review || review.status !== "submitted") return { error: "This review is not waiting for a decision." };

  const note = text(form, "note");
  if (form.get("intent") === "return") {
    if (!note) return { error: "Tell the manager what to change." };
    await query("update reviews set status = 'draft', hr_note = $1 where id = $2 and status = 'submitted'", [note, reviewId]);
    revalidatePath("/", "layout");
    return { ok: "Returned to the manager." };
  }

  const managerReviews = (await cycleReviews(review.cycle_id)).filter(
    (other) => other.manager_id === review.manager_id && other.status !== "draft",
  );
  if (findFlags(managerReviews).length > 0 && !note) {
    return { error: "This manager's scores have open flags. Write why the review is fair before you finalise it." };
  }
  await query(
    `update reviews set status = 'finalised', hr_note = $1, finalised_by = $2, finalised_at = now()
     where id = $3 and status = 'submitted'`,
    [note, hr.id, reviewId],
  );
  revalidatePath("/", "layout");
  return { ok: "Review finalised.", celebrate: true };
}

// HR can change a score the manager sent, but only with a reason. The manager's
// own score is kept, and the employee is told that HR adjusted it.
export async function adjustScores(reviewId: number, _: FormState, form: FormData): Promise<FormState> {
  await requireRole("hr");
  const reason = text(form, "reason");
  if (reason.length < 10) return { error: "Write why you are changing this. The employee will read it." };

  const result = await transaction(async (client) => {
    // Locking the row stops a second HR tab from finalising halfway through.
    const review = await client.query("select status from reviews where id = $1 for update", [reviewId]);
    if (review.rows[0]?.status !== "submitted") return "closed";

    const ratings = await client.query("select standard_id, score, manager_score from ratings where review_id = $1", [reviewId]);
    let changed = 0;
    for (const rating of ratings.rows) {
      const score = Number(form.get(`score_${rating.standard_id}`));
      if (!Number.isInteger(score) || score < 1 || score > 5 || score === rating.score) continue;
      const original = rating.manager_score ?? rating.score;
      const restored = score === original;
      await client.query(
        "update ratings set score = $1, manager_score = $2, adjust_reason = $3 where review_id = $4 and standard_id = $5",
        [score, restored ? null : original, restored ? "" : reason, reviewId, rating.standard_id],
      );
      changed++;
    }
    return changed > 0 ? "saved" : "same";
  });
  if (result === "closed") return { error: "This review is not waiting for a decision any more." };
  if (result === "same") return { error: "Change at least one score first." };
  revalidatePath("/", "layout");
  return { ok: "Scores adjusted." };
}

export async function saveStandard(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  await requireRole("hr");
  const [open] = await query("select 1 from cycles where status = 'open'");
  if (open) return { error: "Standards are locked while a cycle is open." };

  const name = text(form, "name");
  const description = text(form, "description");
  const anchors = [1, 2, 3, 4, 5].map((score) => text(form, `anchor_${score}`));
  if (!name || !description || anchors.some((anchor) => !anchor)) {
    return { error: "Fill in the name, the description and all five scores." };
  }
  try {
    if (id) {
      await query("update standards set name = $1, description = $2, anchors = $3, active = $4 where id = $5", [
        name,
        description,
        anchors,
        form.get("active") === "on",
        id,
      ]);
    } else {
      await query("insert into standards (name, description, anchors) values ($1, $2, $3)", [name, description, anchors]);
    }
  } catch (error) {
    if (isDuplicate(error)) return { error: "Another standard already has this name." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: "Standard saved." };
}

export async function addPerson(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("hr");
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const role = text(form, "role");
  const jobTitle = text(form, "job_title");
  const department = text(form, "department");
  const password = String(form.get("password") ?? "");
  const managerId = Number(form.get("manager_id")) || null;

  if (!name || !jobTitle || !department) return { error: "Fill in the name, job title and department." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email address." };
  if (!["hr", "manager", "employee"].includes(role)) return { error: "Choose a role." };
  if (password.length < 8) return { error: "The starting password needs at least 8 characters." };
  if (role === "employee") {
    const [manager] = await query("select 1 from users where id = $1 and role = 'manager'", [managerId]);
    if (!manager) return { error: "Choose the manager who will review this person." };
  }

  try {
    await transaction(async (client) => {
      const { rows } = await client.query(
        `insert into users (name, email, password_hash, role, job_title, department, manager_id)
         values ($1, $2, $3, $4, $5, $6, $7) returning id`,
        [name, email, hashPassword(password), role, jobTitle, department, role === "employee" ? managerId : null],
      );
      // Someone who joins during a cycle gets a review in it.
      if (role === "employee") {
        await client.query(
          `insert into reviews (cycle_id, employee_id, manager_id)
           select id, $1, $2 from cycles where status = 'open'`,
          [rows[0].id, managerId],
        );
      }
    });
  } catch (error) {
    if (isDuplicate(error)) return { error: "Someone already uses this email." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: `${name} added.` };
}

export async function openCycle(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("hr");
  const name = text(form, "name");
  const startsOn = text(form, "starts_on");
  const endsOn = text(form, "ends_on");
  if (!name) return { error: "Name the cycle." };
  if (!isDate(startsOn) || !isDate(endsOn) || endsOn <= startsOn) return { error: "The end date must be after the start date." };

  try {
    await transaction(async (client) => {
      const { rows } = await client.query("insert into cycles (name, starts_on, ends_on) values ($1, $2, $3) returning id", [
        name,
        startsOn,
        endsOn,
      ]);
      await client.query(
        `insert into reviews (cycle_id, employee_id, manager_id)
         select $1, id, manager_id from users where role = 'employee' and manager_id is not null`,
        [rows[0].id],
      );
    });
  } catch (error) {
    if (isDuplicate(error)) return { error: "Close the open cycle first, and use a name that has not been used." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: "Cycle opened. Every employee now has a draft review." };
}

export async function closeCycle(cycleId: number): Promise<FormState> {
  await requireRole("hr");
  const closed = await query(
    `update cycles set status = 'closed' where id = $1 and status = 'open'
     and not exists (select 1 from reviews where cycle_id = $1 and status = 'submitted') returning id`,
    [cycleId],
  );
  if (closed.length === 0) return { error: "Decide the reviews that are waiting for HR first." };
  revalidatePath("/", "layout");
  return { ok: "Cycle closed." };
}

// ---- Employee --------------------------------------------------------------

export async function acknowledgeReview(reviewId: number, _: FormState, form: FormData): Promise<FormState> {
  const employee = await requireRole("employee");
  const updated = await query(
    `update reviews set acknowledged_at = now(), employee_comment = $1
     where id = $2 and employee_id = $3 and status = 'finalised' and acknowledged_at is null returning id`,
    [text(form, "comment"), reviewId, employee.id],
  );
  if (updated.length === 0) return { error: "This review has already been acknowledged." };
  revalidatePath("/", "layout");
  return { ok: "Thank you. HR can see your response." };
}
