import { useEffect, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Employee, GroupDto, fmtMinutes } from "../../../types/dienstplan";

type KibizDraft = Record<number, { hours: number; minutes: number }>;

export function GroupStatsCard({
  groups,
  employees,
  isSaving,
  readOnly = false,
  onSaveKibiz,
}: {
  groups: GroupDto[];
  employees: Employee[];
  isSaving: boolean;
  readOnly?: boolean;
  onSaveKibiz: (id: number, kibizHours: number, kibizMinutes: number) => Promise<GroupDto | null>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<KibizDraft>({});

  const kibizGroups = groups.filter((g) => g.land !== null);

  useEffect(() => {
    const next: KibizDraft = {};
    for (const g of kibizGroups) {
      next[g.id] = { hours: g.kibizHours ?? 0, minutes: g.kibizMinutes ?? 0 };
    }
    setDraft(next);
  }, [groups]);

  useEffect(() => {
    if (readOnly) setEditing(false);
  }, [readOnly]);

  async function saveAll() {
    let allOk = true;
    for (const g of kibizGroups) {
      const val = draft[g.id] ?? { hours: g.kibizHours, minutes: g.kibizMinutes };
      if (val.hours !== g.kibizHours || val.minutes !== g.kibizMinutes) {
        const res = await onSaveKibiz(g.id, val.hours, val.minutes);
        if (!res) allOk = false;
      }
    }
    if (allOk) {
      setEditing(false);
    }
  }

  function cancel() {
    const next: KibizDraft = {};
    for (const g of kibizGroups) {
      next[g.id] = { hours: g.kibizHours ?? 0, minutes: g.kibizMinutes ?? 0 };
    }
    setDraft(next);
    setEditing(false);
  }

  function updateDraft(id: number, field: "hours" | "minutes", raw: string) {
    const num = Math.max(0, Number(raw) || 0);
    setDraft((prev) => ({
      ...prev,
      [id]: {
        hours: field === "hours" ? Math.min(999, num) : (prev[id]?.hours ?? 0),
        minutes: field === "minutes" ? Math.min(59, num) : (prev[id]?.minutes ?? 0),
      },
    }));
  }

  const rows = kibizGroups.map((g) => {
    const actualMin = employees
      .filter((e) => e.group === g.bezeichnung)
      .reduce((sum, e) => sum + e.weeklyHours * 60 + e.weeklyMinutes, 0);
    const val = editing ? draft[g.id] : { hours: g.kibizHours, minutes: g.kibizMinutes };
    const kibizMin = (val?.hours ?? 0) * 60 + (val?.minutes ?? 0);
    const diffMin = kibizMin > 0 ? actualMin - kibizMin : null;
    return { g, actualMin, kibizMin, diffMin };
  });

  const totalActualMin = rows.reduce((s, r) => s + r.actualMin, 0);
  const totalKibizMin = rows.reduce((s, r) => s + r.kibizMin, 0);
  const totalDiffMin = totalKibizMin > 0 ? totalActualMin - totalKibizMin : null;

  return (
    <div className="bg-card rounded-lg border border-border p-4 h-full">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
          Gruppenstunden
        </h3>
        {!readOnly && (
          <div className="flex gap-2 shrink-0">
            {editing ? (
              <>
                <button
                  onClick={saveAll}
                  disabled={isSaving}
                  className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Check size={12} /> Speichern
                </button>
                <button
                  onClick={cancel}
                  disabled={isSaving}
                  className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
                >
                  <X size={12} /> Abbrechen
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
              >
                <Pencil size={12} /> Bearbeiten
              </button>
            )}
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-1.5 pr-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                Gruppe
              </th>
              <th className="text-right py-1.5 px-2 text-[10px] uppercase tracking-widest text-muted-foreground font-medium whitespace-nowrap">
                Personalkraftstunden
              </th>
              <th className="text-right py-1.5 px-2 text-[10px] uppercase tracking-widest text-muted-foreground font-medium whitespace-nowrap">
                Laut KiBiZ
              </th>
              <th className="text-right py-1.5 pl-2 text-[10px] uppercase tracking-widest text-muted-foreground font-medium whitespace-nowrap">
                Differenz
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ g, actualMin, kibizMin, diffMin }) => (
              <tr key={g.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                <td className="py-1.5 pr-3 text-xs font-medium">{g.bezeichnung}</td>
                <td className="py-1.5 px-2 text-right text-xs font-mono tabular-nums">
                  {fmtMinutes(actualMin)}
                </td>
                <td className="py-1.5 px-2 text-right">
                  {editing && !readOnly ? (
                    <div className="inline-flex items-center justify-end gap-1">
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={draft[g.id]?.hours ?? 0}
                        onChange={(e) => updateDraft(g.id, "hours", e.target.value)}
                        className="w-12 px-1 py-0.5 rounded border border-border bg-input-background text-xs text-center font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                      <span className="text-[10px] text-muted-foreground">h</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        step={5}
                        value={draft[g.id]?.minutes ?? 0}
                        onChange={(e) => updateDraft(g.id, "minutes", e.target.value)}
                        className="w-11 px-1 py-0.5 rounded border border-border bg-input-background text-xs text-center font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                      <span className="text-[10px] text-muted-foreground">m</span>
                    </div>
                  ) : (
                    <span className="text-xs font-mono tabular-nums text-muted-foreground">
                      {kibizMin > 0 ? fmtMinutes(kibizMin) : "–"}
                    </span>
                  )}
                </td>
                <td className="py-1.5 pl-2 text-right">
                  {diffMin === null ? (
                    <span className="text-xs text-muted-foreground">–</span>
                  ) : (
                    <span
                      className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                        diffMin >= 0 ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {diffMin > 0 ? `+${fmtMinutes(diffMin)}` : fmtMinutes(diffMin)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-t border-border bg-muted/20">
              <td className="py-1.5 pr-3 text-xs font-semibold">Gesamt</td>
              <td className="py-1.5 px-2 text-right text-xs font-mono tabular-nums font-semibold">
                {fmtMinutes(totalActualMin)}
              </td>
              <td className="py-1.5 px-2 text-right text-xs font-mono tabular-nums font-semibold text-muted-foreground">
                {totalKibizMin > 0 ? fmtMinutes(totalKibizMin) : "–"}
              </td>
              <td className="py-1.5 pl-2 text-right">
                {totalDiffMin === null ? (
                  <span className="text-xs text-muted-foreground">–</span>
                ) : (
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      totalDiffMin >= 0 ? "text-green-700" : "text-amber-700"
                    }`}
                  >
                    {totalDiffMin > 0 ? `+${fmtMinutes(totalDiffMin)}` : fmtMinutes(totalDiffMin)}
                  </span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
