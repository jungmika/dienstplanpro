import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { Employee } from "../../../types/dienstplan";

export function Sidebar({
  groups,
  employees,
  selectedId,
  collapsedGroups,
  readOnly = false,
  onToggleGroup,
  onSelectEmployee,
  onOpenAddModal,
}: {
  groups: string[];
  employees: Employee[];
  selectedId?: string;
  collapsedGroups: Set<string>;
  readOnly?: boolean;
  onToggleGroup: (g: string) => void;
  onSelectEmployee: (id: string) => void;
  onOpenAddModal: () => void;
}) {
  const grouped = groups.map((g) => ({
    group: g,
    members: employees.filter((e) => e.group === g),
  }));

  return (
    <aside className="w-56 shrink-0 border-r border-border bg-card flex flex-col sticky top-[3.35rem] h-[calc(100vh-3.35rem)] self-start overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border shrink-0">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
          Mitarbeiter
        </span>
        {!readOnly && (
          <button
            onClick={onOpenAddModal}
            className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Mitarbeiter hinzufügen"
          >
            <Plus size={12} />
          </button>
        )}
      </div>
      <div className="overflow-y-auto flex-1 py-1">
        {grouped.map(({ group, members }) => (
          <div key={group}>
            <button
              onClick={() => onToggleGroup(group)}
              className="w-full flex items-center gap-1.5 px-3 py-1.5 text-left text-[10px] uppercase tracking-widest text-muted-foreground font-semibold hover:bg-muted/50 transition-colors"
            >
              <span className="shrink-0">
                {collapsedGroups.has(group) ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              </span>
              <span className="flex-1 text-left leading-tight">{group}</span>
              <span className="ml-auto text-[9px] opacity-60 shrink-0">{members.length}</span>
            </button>
            {!collapsedGroups.has(group) &&
              members.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => onSelectEmployee(emp.id)}
                  className={`w-full text-left px-5 py-1.5 text-xs transition-colors ${
                    selectedId === emp.id
                      ? "bg-primary/10 text-primary font-medium border-r-2 border-primary"
                      : "text-foreground hover:bg-muted/50"
                  }`}
                >
                  {emp.name}
                </button>
              ))}
          </div>
        ))}
      </div>
    </aside>
  );
}
