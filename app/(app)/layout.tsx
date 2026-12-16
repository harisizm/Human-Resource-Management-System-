import { redirect } from "next/navigation";
import { Nav } from "@/components/nav";
import { currentUser } from "@/lib/auth";

// Keeps the menu in place while the page beside it changes. Each page still
// checks the role itself, because a layout does not run again on every visit.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");

  return (
    <div className="lg:pl-64">
      <Nav name={user.name} jobTitle={user.job_title} role={user.role} />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
