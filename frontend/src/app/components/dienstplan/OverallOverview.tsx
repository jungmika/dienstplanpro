import { useState } from "react";
import { ExternalLink, Minimize2 } from "lucide-react";
import { DAYS, Employee, GroupDto, LANDS } from "../../../types/dienstplan";
import { ScheduleCell } from "./ScheduleCell";

export function OverallOverview({
  employees,
  groups,
  initialFilter = "ALL",
  hideFilter = false,
  title,
  isPoppedOut,
  onTogglePopout,
  onFilterChange,
}: {
  employees: Employee[];
  groups: GroupDto[];
  initialFilter?: string;
  hideFilter?: boolean;
  title?: string;
  isPoppedOut?: (landFilter: string) => boolean;
  onTogglePopout?: (landFilter: string) => void;
  onFilterChange?: (landFilter: string) => void;
}) {
  const [landFilter, setLandFilter] = useState<string>(initialFilter);

  const visibleGroups =
    landFilter === "ALL"
      ? groups.map((g) => g.bezeichnung)
      : groups.filter((g) => g.land === landFilter).map((g) => g.bezeichnung);

  const heading = title ?? (landFilter === "ALL" ? "Gesamtübersicht" : `Übersicht · ${landFilter}`);
  const activePoppedOut = isPoppedOut ? isPoppedOut(landFilter) : false;

  function changeFilter(next: string) {
    setLandFilter(next);
    onFilterChange?.(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {heading}
          </h3>
          {activePoppedOut && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              Ausgeklappt
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!hideFilter && (
            <div className="inline-flex rounded-md border border-border bg-background p-0.5">
              <button
                onClick={() => changeFilter("ALL")}
                className={`px-2.5 py-0.5 text-[11px] rounded transition-colors ${
                  landFilter === "ALL"
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Alle
              </button>
              {LANDS.map((land) => (
                <button
                  key={land}
                  onClick={() => changeFilter(land)}
                  className={`px-2.5 py-0.5 text-[11px] rounded transition-colors ${
                    landFilter === land
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {land}
                </button>
              ))}
            </div>
          )}
          {onTogglePopout && (
            <button
              onClick={() => onTogglePopout(landFilter)}
              className={`flex items-center gap-1.5 px-2.5 py-1 border rounded text-[10px] uppercase tracking-wider transition-colors ${
                activePoppedOut
                  ? "border-primary/40 bg-primary/10 text-primary font-medium hover:bg-primary/15"
                  : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              title={
                activePoppedOut
                  ? "Ausgeklapptes Fenster schließen"
                  : "Übersicht in eigenem Fenster ausklappen"
              }
            >
              {activePoppedOut ? <Minimize2 size={11} /> : <ExternalLink size={11} />}
              {activePoppedOut ? "Einklappen" : "Ausklappen"}
            </button>
          )}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="text-sm border-collapse w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 pr-4 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-28 sticky left-0 bg-card z-10">
                Tag
              </th>
              {visibleGroups.map((g) => (
                <th
                  key={g}
                  className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium min-w-[150px]"
                >
                  {g}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                <td className="py-2.5 pr-4 text-xs font-medium align-top sticky left-0 bg-card">
                  {day}
                </td>
                {visibleGroups.map((g) => {
                  const members = employees.filter((e) => e.group === g);
                  return (
                    <td key={g} className="py-2.5 px-3 align-top">
                      <div className="flex flex-col gap-1.5">
                        {members.length === 0 ? (
                          <span className="text-muted-foreground text-xs italic">–</span>
                        ) : (
                          members.map((m) => (
                            <div key={m.id} className="flex flex-col gap-0.5">
                              <span className="text-[10px] text-muted-foreground font-medium">
                                {m.name.split(" ")[0]}
                              </span>
                              <ScheduleCell day={m.schedule[day]} colored />
                            </div>
                          ))
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
