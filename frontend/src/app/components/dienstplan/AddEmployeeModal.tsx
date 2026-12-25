import { useState } from "react";
import { DEFAULT_GROUPS, Employee, EmployeeInfoInput } from "../../../types/dienstplan";

export function AddEmployeeModal({
  groups,
  isSaving,
  onClose,
  onAdd,
}: {
  groups: string[];
  isSaving: boolean;
  onClose: () => void;
  onAdd: (input: EmployeeInfoInput) => Promise<Employee | null>;
}) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState(40);
  const [minutes, setMinutes] = useState(0);
  const [group, setGroup] = useState<string>(groups[0] ?? DEFAULT_GROUPS[0]);

  async function submit() {
    if (!name.trim() || isSaving) return;
    const created = await onAdd({
      name: name.trim(),
      weeklyHours: hours,
      weeklyMinutes: minutes,
      group,
      isAzubi: false,
    });
    if (created) {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-card rounded-xl border border-border shadow-xl p-6 w-[400px]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold mb-5">Neuer Mitarbeiter</h2>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">
              Name
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Vorname Nachname"
              className="w-full px-3 py-2 rounded border border-border bg-input-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">
              Wochenstunden
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={99}
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded border border-border bg-input-background text-sm text-center focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-sm text-muted-foreground">h</span>
              <input
                type="number"
                min={0}
                max={59}
                step={5}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded border border-border bg-input-background text-sm text-center focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-sm text-muted-foreground">min</span>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">
              Gruppe
            </label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              className="w-full px-3 py-2 rounded border border-border bg-input-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-6 justify-end">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 border border-border rounded text-sm text-muted-foreground hover:bg-muted transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={submit}
            disabled={!name.trim() || isSaving}
            className="px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Hinzufügen
          </button>
        </div>
      </div>
    </div>
  );
}
