import { useState } from "react";
import { Minus, Plus, Printer, Trash2, X } from "lucide-react";
import { Employee, GroupDto, LANDS, PrintJobItem } from "../../../types/dienstplan";

type OptionEntry = Omit<PrintJobItem, "copies">;

function OptionRow({
  option,
  count,
  onAdd,
}: {
  option: OptionEntry;
  count: number;
  onAdd: (opt: OptionEntry) => void;
}) {
  const selected = count > 0;
  return (
    <button
      type="button"
      onClick={() => onAdd(option)}
      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-left text-xs transition-colors ${
        selected
          ? "border-primary/40 bg-primary/10 text-primary font-medium hover:bg-primary/15"
          : "border-border bg-background text-foreground hover:bg-muted/70"
      }`}
    >
      <span className="truncate">{option.label}</span>
      <span className="inline-flex items-center gap-1 shrink-0">
        {selected && (
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground">
            {count}×
          </span>
        )}
        <Plus size={13} className={selected ? "text-primary" : "text-muted-foreground"} />
      </span>
    </button>
  );
}

export function PrintModal({
  groups,
  employees,
  onClose,
  onPrint,
}: {
  groups: GroupDto[];
  employees: Employee[];
  onClose: () => void;
  onPrint: (jobs: PrintJobItem[]) => void;
}) {
  const [jobs, setJobs] = useState<PrintJobItem[]>([]);

  const overallOptions: OptionEntry[] = [
    { key: "overall", mode: "overall", label: "Gesamtübersicht", categoryLabel: "Gesamt" },
  ];
  const landOptions: OptionEntry[] = LANDS.map((land) => ({
    key: `land:${land}`,
    mode: "land",
    label: land,
    categoryLabel: "Land",
    land,
  }));
  const groupOptions: OptionEntry[] = groups.map((g) => ({
    key: `group:${g.bezeichnung}`,
    mode: "group",
    label: g.bezeichnung,
    categoryLabel: "Gruppe",
    groupName: g.bezeichnung,
  }));
  const personOptions: OptionEntry[] = employees.map((e) => ({
    key: `person:${e.id}`,
    mode: "person",
    label: e.name,
    categoryLabel: "Person",
    employeeId: e.id,
  }));

  function addJob(opt: OptionEntry) {
    setJobs((prev) => {
      const existing = prev.find((j) => j.key === opt.key);
      if (existing) {
        return prev.map((j) => (j.key === opt.key ? { ...j, copies: j.copies + 1 } : j));
      }
      return [...prev, { ...opt, copies: 1 }];
    });
  }

  function changeCopies(key: string, delta: number) {
    setJobs((prev) =>
      prev
        .map((j) => (j.key === key ? { ...j, copies: j.copies + delta } : j))
        .filter((j) => j.copies > 0)
    );
  }

  function removeJob(key: string) {
    setJobs((prev) => prev.filter((j) => j.key !== key));
  }

  function getCount(key: string): number {
    return jobs.find((j) => j.key === key)?.copies ?? 0;
  }

  const totalPages = jobs.reduce((sum, j) => sum + j.copies, 0);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-card rounded-xl border border-border shadow-xl p-6 w-full max-w-[820px] max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <Printer size={16} className="text-primary" />
            <h2 className="text-base font-semibold">Dienstplan drucken</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Schließen"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-muted-foreground mb-3 shrink-0">
          Klicke auf eine Zeile, um sie zur Druckauftragsliste hinzuzufügen. Mehrfaches Klicken erhöht die Anzahl der Kopien.
        </p>

        {/* 4 columns side by side */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground pb-1 border-b border-border">
              Gesamt
            </div>
            {overallOptions.map((opt) => (
              <OptionRow key={opt.key} option={opt} count={getCount(opt.key)} onAdd={addJob} />
            ))}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground pb-1 border-b border-border">
              Land
            </div>
            {landOptions.map((opt) => (
              <OptionRow key={opt.key} option={opt} count={getCount(opt.key)} onAdd={addJob} />
            ))}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground pb-1 border-b border-border">
              Gruppe
            </div>
            {groupOptions.map((opt) => (
              <OptionRow key={opt.key} option={opt} count={getCount(opt.key)} onAdd={addJob} />
            ))}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground pb-1 border-b border-border">
              Person
            </div>
            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[260px] pr-0.5">
              {personOptions.length === 0 ? (
                <span className="text-xs text-muted-foreground italic">Keine Mitarbeiter</span>
              ) : (
                personOptions.map((opt) => (
                  <OptionRow key={opt.key} option={opt} count={getCount(opt.key)} onAdd={addJob} />
                ))
              )}
            </div>
          </div>
        </div>

        {/* Print queue (compact grouped - Variante A) */}
        <div className="bg-muted/40 rounded-lg border border-border p-3 mb-4 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">
              Druckauftragsliste · {totalPages} {totalPages === 1 ? "Seite" : "Seiten"}
            </span>
            {jobs.length > 0 && (
              <button
                type="button"
                onClick={() => setJobs([])}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 size={11} /> Liste leeren
              </button>
            )}
          </div>
          {jobs.length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-1">
              Noch nichts ausgewählt. Wähle oben mindestens eine Übersicht oder Person aus.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[150px] overflow-y-auto">
              {jobs.map((job) => (
                <div
                  key={job.key}
                  className="flex items-center justify-between gap-2 bg-card border border-border rounded px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground shrink-0">
                      {job.categoryLabel}
                    </span>
                    <span className="font-medium truncate">{job.label}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => changeCopies(job.key, -1)}
                      className="w-6 h-6 rounded border border-border flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      title="Eine Kopie weniger"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-7 text-center font-mono font-semibold text-xs">{job.copies}×</span>
                    <button
                      type="button"
                      onClick={() => changeCopies(job.key, 1)}
                      className="w-6 h-6 rounded border border-border flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      title="Eine Kopie mehr"
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeJob(job.key)}
                      className="w-6 h-6 ml-1 rounded border border-destructive/30 flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors"
                      title="Entfernen"
                    >
                      <X size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-muted-foreground">
            Format: <strong>A4 Querformat</strong> · je 1 DIN-A4-Seite · auch als PDF speicherbar
          </p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-border rounded text-sm text-muted-foreground hover:bg-muted transition-colors"
            >
              Abbrechen
            </button>
            <button
              onClick={() => onPrint(jobs)}
              disabled={totalPages === 0}
              className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Printer size={14} />
              {totalPages > 0
                ? `${totalPages} ${totalPages === 1 ? "Seite" : "Seiten"} drucken / PDF`
                : "Drucken / PDF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
