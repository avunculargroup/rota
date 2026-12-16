import type { Worker } from "@/domain/types";
import { pickerWorkers } from "./picker";

/** The viewer picker's options: the team, then marketplace workers, by short name. */
export function WorkerOptions({ workers, currentId }: { workers: Worker[]; currentId: string }) {
  const listed = pickerWorkers(workers, currentId);
  const group = (pool: Worker["pool"], label: string) => {
    const inPool = listed.filter((w) => w.pool === pool);
    if (inPool.length === 0) return null;
    return (
      <optgroup label={label}>
        {inPool.map((w) => (
          <option key={w.id} value={w.id}>
            {w.firstName} {w.lastInitial}.
          </option>
        ))}
      </optgroup>
    );
  };
  return (
    <>
      {group("team", "Team")}
      {group("marketplace", "Marketplace")}
    </>
  );
}
