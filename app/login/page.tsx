import { redirect } from "next/navigation";
import { currentUser, HOME } from "@/lib/auth";
import { LoginForm } from "./login-form";

// How many dots rest on each score once the pile has spread out.
const FAIR = [2, 5, 8, 6, 4];

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect(HOME[user.role]);

  return (
    <main className="grid min-h-dvh gap-4 bg-white p-4 lg:grid-cols-[1.15fr_1fr]">
      <section className="flex flex-col rounded-3xl bg-brand p-6 text-white sm:p-10">
        <p className="font-display text-2xl font-bold tracking-tight">HR-ish</p>
        <h1 className="mt-8 max-w-xl leading-[1.05] sm:text-6xl lg:mt-auto">See bias before it becomes a rating</h1>
        <Artwork />
      </section>
      <section className="flex items-center justify-center px-2 py-8">
        <div className="page w-full max-w-sm">
          <h2 className="mb-6 text-3xl">Who are you today?</h2>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}

function Artwork() {
  const dots = FAIR.flatMap((count, score) => Array.from({ length: count }, (_, i) => ({ score, i })));
  // Three dots to a row, each 4% of the width apart from the next.
  const x = (score: number, i: number) => `${score * 20 + 4 + (i % 3) * 4.4}%`;
  const y = (i: number) => `${Math.floor(i / 3) * 10.5}%`;

  return (
    <div aria-hidden="true" className="mt-8 max-w-2xl lg:mt-12">
      <div className="relative h-36 sm:h-60">
        {dots.map(({ score, i }, n) => (
          <span
            key={n}
            className="spread absolute size-2.5 rounded-full sm:size-5"
            style={{
              "--fair-x": x(score, i),
              "--fair-y": y(i),
              // The dark green of a 5 would vanish on this background.
              "--fair-colour": score === 4 ? "var(--color-lime)" : `var(--color-score-${score + 1})`,
              "--pile-x": x(4, n),
              "--pile-y": y(n),
              animationDelay: `${800 + n * 22}ms`,
            } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-5 border-t-2 border-white/30 pt-3 font-display text-lg font-bold">
        {[1, 2, 3, 4, 5].map((score) => <span key={score} className="pl-[32%]">{score}</span>)}
      </div>
    </div>
  );
}
