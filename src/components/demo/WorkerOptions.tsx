import type { Worker } from "@/domain/types";

/** The viewer picker's options: the team, then marketplace workers, by short name. */
export function WorkerOptions({ workers }: { workers: Worker[] }) {
  const group = (pool: Worker["pool"], label: string) => (
    <optgroup label={label}>
      {workers
        .filter((w) => w.pool === pool)
        .map((w) => (
          <option key={w.id} value={w.id}>
            {w.firstName} {w.lastInitial}.
          </option>
        ))}
    </optgroup>
  );
  return (
    <>
      {group("team", "Team")}
      {group("marketplace", "Marketplace")}
    </>
  );
}
