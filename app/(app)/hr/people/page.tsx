import { UserPlus } from "lucide-react";
import { addPerson } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { ManagerRow } from "@/components/hierarchy";
import { Page } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { allPeople } from "@/lib/data";

export default async function PeoplePage() {
  await requireRole("hr");
  const people = await allPeople();
  const managers = people.filter((person) => person.role === "manager");
  const hr = people.filter((person) => person.role === "hr");

  return (
    <Page
      title="People"
      intro={`${people.length} people, ${managers.length} teams.`}
      action={
        <Dialog title="Add a person" label={<><UserPlus size={18} aria-hidden="true" />Add a person</>}>
          <ActionForm action={addPerson} clearOnSuccess className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Full name</span>
              <input className="input" name="name" required />
            </label>
            <label>
              <span className="label">Email</span>
              <input className="input" name="email" type="email" required autoComplete="off" />
            </label>
            <label>
              <span className="label">Job title</span>
              <input className="input" name="job_title" required />
            </label>
            <label>
              <span className="label">Department</span>
              <input className="input" name="department" required />
            </label>
            <label>
              <span className="label">Role</span>
              <select className="input" name="role" defaultValue="employee">
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="hr">HR</option>
              </select>
            </label>
            <label>
              <span className="label">Reports to (employees only)</span>
              <select className="input" name="manager_id" defaultValue="">
                <option value="">Choose a manager</option>
                {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}
              </select>
            </label>
            <label className="sm:col-span-2">
              <span className="label">Starting password</span>
              <input className="input" name="password" type="password" minLength={8} required autoComplete="new-password" />
            </label>
            <button className="btn sm:col-span-2">Add person</button>
          </ActionForm>
        </Dialog>
      }
    >
      <section className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        {managers.map((manager) => {
          const team = people.filter((person) => person.manager_id === manager.id);
          return (
            <article key={manager.id} className="rounded-3xl bg-white p-2">
              <ManagerRow name={manager.name} jobTitle={manager.job_title} people={team.length} />
              <ul className="tree">
                {team.map((person) => <PersonRow key={person.id} name={person.name} jobTitle={person.job_title} />)}
              </ul>
            </article>
          );
        })}
        <article className="card">
          <h2 className="text-lg">Human Resources</h2>
          <p className="mb-2 text-sm text-muted">Supports every team</p>
          <ul>
            {hr.map((person) => <PersonRow key={person.id} name={person.name} jobTitle={person.job_title} />)}
          </ul>
        </article>
      </section>
    </Page>
  );
}

function PersonRow({ name, jobTitle }: { name: string; jobTitle: string }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <Avatar name={name} />
      <div>
        <p className="font-bold">{name}</p>
        <p className="text-sm text-muted">{jobTitle}</p>
      </div>
    </li>
  );
}
