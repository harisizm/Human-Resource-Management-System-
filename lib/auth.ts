import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./db";
import type { Role, User } from "./types";

const COOKIE = "session";
const EIGHT_HOURS = 8 * 60 * 60;

function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set. See README.md.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

// The cookie holds "userId.expiry.signature", so it cannot be edited to become
// another user without the secret.
export async function startSession(userId: number) {
  const value = `${userId}.${Date.now() + EIGHT_HOURS * 1000}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: EIGHT_HOURS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const [id, expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!signature) return null;

  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (Number(expires) < Date.now()) return null;

  const [user] = await query<User>(
    "select id, name, email, role, job_title, department, manager_id from users where id = $1",
    [Number(id)],
  );
  return user ?? null;
});

export const HOME: Record<Role, string> = { hr: "/hr", manager: "/team", employee: "/me" };

// Every page and every server action calls this first.
export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect(HOME[user.role]);
  return user;
}
