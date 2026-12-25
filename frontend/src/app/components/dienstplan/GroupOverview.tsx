import { ExternalLink, Minimize2 } from "lucide-react";
import { DAYS, Employee } from "../../../types/dienstplan";
import { ScheduleCell } from "./ScheduleCell";

export function GroupOverview({
  employees,
  groupName,
  isPoppedOut = false,
  onTogglePopout,
}: {
  employees: Employee[];
  groupName: string;
  isPoppedOut?: boolean;
  onTogglePopout?: () => void;
}) {
  const members = employees.filter((e) => e.group === groupName);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Gruppenübersicht · {groupName}
          </h3>
          {isPoppedOut && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              Ausgeklappt
            </span>
          )}
        </div>
        {onTogglePopout && (
          <button
            onClick={onTogglePopout}
            className={`flex items-center gap-1.5 px-2.5 py-1 border rounded text-[10px] uppercase tracking-wider transition-colors shrink-0 ${
              isPoppedOut
                ? "border-primary/40 bg-primary/10 text-primary font-medium hover:bg-primary/15"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            title={
              isPoppedOut
                ? "Ausgeklapptes Fenster schließen"
                : "Gruppenübersicht in eigenem Fenster ausklappen"
            }
          >
            {isPoppedOut ? <Minimize2 size={11} /> : <ExternalLink size={11} />}
            {isPoppedOut ? "Einklappen" : "Ausklappen"}
          </button>
        )}
      </div>
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">Keine Mitarbeiter in dieser Gruppe.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 pr-4 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-28">
                  Tag
                </th>
                {members.map((m) => (
                  <th
                    key={m.id}
                    className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium min-w-[130px]"
                  >
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day) => (
                <tr key={day} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="py-2.5 pr-4 text-xs font-medium">{day}</td>
                  {members.map((m) => (
                    <td key={m.id} className="py-2.5 px-3 align-top">
                      <ScheduleCell day={m.schedule[day]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
