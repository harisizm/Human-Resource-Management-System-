"use client";

import { ArrowRight, ChevronDown, ShieldCheck, Sparkles, Users } from "lucide-react";
import { demoLogin, login } from "@/app/actions";
import { ActionForm } from "@/components/action-form";

const ROLES = [
  { role: "hr", label: "HR", text: "Check scores and decide reviews", Icon: ShieldCheck, colours: "bg-lime" },
  { role: "manager", label: "Manager", text: "Log incidents and write reviews", Icon: Users, colours: "bg-mint" },
  { role: "employee", label: "Employee", text: "See feedback and respond", Icon: Sparkles, colours: "bg-warn-soft" },
] as const;

export function LoginForm() {
  return (
    <>
      <ActionForm action={demoLogin} className="space-y-3">
        {ROLES.map(({ role, label, text, Icon, colours }) => (
          <button
            key={role}
            name="role"
            value={role}
            className={`group flex w-full items-center gap-4 rounded-2xl p-4 text-left transition duration-200 hover:-translate-y-1 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 ${colours}`}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand text-white">
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="block font-display text-xl font-bold">{label}</span>
              <span className="block text-sm">{text}</span>
            </span>
            <ArrowRight size={20} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
          </button>
        ))}
      </ActionForm>

      {/* For people HR adds in the app, who have no button above. */}
      <details className="group mt-6">
        <summary className="flex min-h-11 list-none items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
          Use an email and password
          <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
        </summary>
        <ActionForm action={login} className="mt-2 space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input className="input" id="email" name="email" type="email" autoComplete="username" required />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="btn w-full">Sign in</button>
        </ActionForm>
      </details>
    </>
  );
}
