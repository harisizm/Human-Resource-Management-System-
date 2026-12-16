import { Avatar } from "./avatar";

// The dark row at the top of a team. People who report to this manager go in a
// `tree` list right below it, and the lines in globals.css join the two.
type Props = { name: string; jobTitle: string; people: number; children?: React.ReactNode };

export function ManagerRow({ name, jobTitle, people, children }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-brand p-4 text-white">
      <Avatar name={name} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-lime">Line manager</p>
        <h2 className="truncate text-lg">{name}</h2>
        <p className="text-sm text-white/80">
          {jobTitle}, {people} {people === 1 ? "person" : "people"}
        </p>
      </div>
      {children}
    </div>
  );
}
