import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-24">
      <h1>This page is not available</h1>
      <p className="text-muted">It may not exist, or your account may not have access to it.</p>
      <Link href="/" className="btn">Go to my home page</Link>
    </main>
  );
}
