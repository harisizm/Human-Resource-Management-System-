const COLOURS = ["#ffd9cc", "#d9f2c4", "#cfe6ff", "#ffe9a8", "#e6dcff"];

// The colour comes from the name, so a person looks the same on every screen.
export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const letters = name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-bold text-ink ${large ? "size-16 text-xl" : "size-11 text-sm"}`}
      style={{ background: COLOURS[sum % COLOURS.length] }}
    >
      {letters}
    </span>
  );
}
