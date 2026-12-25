import {
  DAYS,
  Employee,
  GroupDto,
  PrintJobItem,
  azubiDayMinutes,
  dayTotalMinutes,
  fmtMinutes,
} from "../../../types/dienstplan";
import { ScheduleCell } from "./ScheduleCell";

function PrintSinglePage({
  job,
  groups,
  employees,
  archiveLabel,
  printedAt,
}: {
  job: PrintJobItem;
  groups: GroupDto[];
  employees: Employee[];
  archiveLabel?: string;
  printedAt: string;
}) {
  let title = "Dienstplan · Gesamtübersicht";
  if (job.mode === "land") title = `Dienstplan · ${job.land}`;
  if (job.mode === "group") title = `Dienstplan · Gruppe ${job.groupName}`;
  if (job.mode === "person") {
    const emp = employees.find((e) => e.id === job.employeeId);
    title = `Dienstplan · ${emp?.name ?? "Mitarbeiter"}`;
  }

  const header = (
    <div className="mb-3 pb-2 border-b border-gray-300 flex items-end justify-between">
      <div>
        <h1 className="text-base font-semibold text-gray-900 leading-tight">{title}</h1>
        {archiveLabel && (
          <p className="text-[10px] text-gray-600 mt-0.5">Archiv-Stand: {archiveLabel}</p>
        )}
      </div>
      <span className="text-[10px] text-gray-500">Stand: {printedAt}</span>
    </div>
  );

  if (job.mode === "person") {
    const emp = employees.find((e) => e.id === job.employeeId);
    if (!emp) return null;
    const totalMin = DAYS.reduce((s, d) => s + dayTotalMinutes(emp.schedule[d]), 0);
    const azubiTotalMin = DAYS.reduce((s, d) => s + azubiDayMinutes(emp.azubiSchedule[d]), 0);

    return (
      <section className="print-page p-2 text-gray-900">
        {header}
        <div className="grid grid-cols-3 gap-3 mb-3 p-2.5 border border-gray-300 rounded text-xs">
          <div>
            <div className="text-[9px] uppercase tracking-widest text-gray-500">Gruppe</div>
            <div className="font-medium mt-0.5">{emp.group}</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-widest text-gray-500">Wochenstunden</div>
            <div className="font-mono font-medium mt-0.5">
              {emp.weeklyHours}h {String(emp.weeklyMinutes).padStart(2, "0")}m
            </div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-widest text-gray-500">Status</div>
            <div className="font-medium mt-0.5">{emp.isAzubi ? "Azubi / SchülerIn" : "Mitarbeiter"}</div>
          </div>
        </div>

        <div className={emp.isAzubi ? "grid grid-cols-2 gap-4 items-start" : ""}>
          <div>
            <h2 className="text-[10px] uppercase tracking-widest font-semibold text-gray-600 mb-1.5">
              Dienstplan
            </h2>
            <table className="w-full text-xs border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider w-28">
                    Tag
                  </th>
                  <th className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider">
                    Zeiten
                  </th>
                  <th className="border border-gray-300 text-right py-1.5 px-2.5 text-[10px] uppercase tracking-wider w-24">
                    Arbeitszeit
                  </th>
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => {
                  const mins = dayTotalMinutes(emp.schedule[day]);
                  return (
                    <tr key={day}>
                      <td className="border border-gray-300 py-1.5 px-2.5 font-medium text-xs">{day}</td>
                      <td className="border border-gray-300 py-1.5 px-2.5">
                        <ScheduleCell day={emp.schedule[day]} />
                      </td>
                      <td className="border border-gray-300 py-1.5 px-2.5 text-right font-mono text-xs">
                        {mins > 0 ? fmtMinutes(mins) : "–"}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-gray-50 font-semibold">
                  <td className="border border-gray-300 py-1.5 px-2.5 text-xs">Gesamt</td>
                  <td className="border border-gray-300 py-1.5 px-2.5" />
                  <td className="border border-gray-300 py-1.5 px-2.5 text-right font-mono text-xs">
                    {fmtMinutes(totalMin)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {emp.isAzubi && (
            <div>
              <h2 className="text-[10px] uppercase tracking-widest font-semibold text-gray-600 mb-1.5">
                Azubi-Dienstplan
              </h2>
              <table className="w-full text-xs border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider w-28">
                      Tag
                    </th>
                    <th className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider">
                      Zeiten / Schule
                    </th>
                    <th className="border border-gray-300 text-right py-1.5 px-2.5 text-[10px] uppercase tracking-wider w-24">
                      Arbeitszeit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day) => {
                    const a = emp.azubiSchedule[day];
                    const mins = azubiDayMinutes(a);
                    return (
                      <tr key={day}>
                        <td className="border border-gray-300 py-1.5 px-2.5 font-medium text-xs">{day}</td>
                        <td className="border border-gray-300 py-1.5 px-2.5">
                          {a.schule ? (
                            <span className="text-[11px] font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              Schule
                            </span>
                          ) : (
                            <ScheduleCell day={{ block1: a.block1, block2: a.block2 }} />
                          )}
                        </td>
                        <td className="border border-gray-300 py-1.5 px-2.5 text-right font-mono text-xs">
                          {mins > 0 ? fmtMinutes(mins) : "–"}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-gray-50 font-semibold">
                    <td className="border border-gray-300 py-1.5 px-2.5 text-xs">Gesamt</td>
                    <td className="border border-gray-300 py-1.5 px-2.5" />
                    <td className="border border-gray-300 py-1.5 px-2.5 text-right font-mono text-xs">
                      {fmtMinutes(azubiTotalMin)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    );
  }

  if (job.mode === "group") {
    const members = employees.filter((e) => e.group === job.groupName);

    return (
      <section className="print-page p-2 text-gray-900">
        {header}
        {members.length === 0 ? (
          <p className="text-xs text-gray-500 italic">Keine Mitarbeiter in dieser Gruppe.</p>
        ) : (
          <table className="w-full text-xs border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider w-24">
                  Tag
                </th>
                {members.map((m) => (
                  <th key={m.id} className="border border-gray-300 text-left py-1.5 px-2.5 text-[10px] uppercase tracking-wider">
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day) => (
                <tr key={day}>
                  <td className="border border-gray-300 py-1.5 px-2.5 font-medium text-xs align-top">
                    {day}
                  </td>
                  {members.map((m) => (
                    <td key={m.id} className="border border-gray-300 py-1.5 px-2.5 align-top">
                      <ScheduleCell day={m.schedule[day]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    );
  }

  // overall or land (compact for guaranteed 1 DIN A4 landscape page)
  const visibleGroups =
    job.mode === "land" ? groups.filter((g) => g.land === job.land) : groups;

  return (
    <section className="print-page p-2 text-gray-900">
      {header}
      <table className="w-full text-[11px] border-collapse border border-gray-300 table-fixed">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-300 text-left py-1 px-2 text-[9px] uppercase tracking-wider w-20">
              Tag
            </th>
            {visibleGroups.map((g) => (
              <th key={g.id} className="border border-gray-300 text-left py-1 px-2 text-[9px] uppercase tracking-wider">
                {g.bezeichnung}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => (
            <tr key={day}>
              <td className="border border-gray-300 py-1 px-2 font-medium text-[11px] align-top">
                {day}
              </td>
              {visibleGroups.map((g) => {
                const members = employees.filter((e) => e.group === g.bezeichnung);
                return (
                  <td key={g.id} className="border border-gray-300 py-1 px-2 align-top">
                    {members.length === 0 ? (
                      <span className="text-[10px] text-gray-400 italic">–</span>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {members.map((m) => (
                          <div key={m.id} className="flex flex-col leading-tight">
                            <span className="text-[9px] font-medium text-gray-600">
                              {m.name.split(" ")[0]}
                            </span>
                            <ScheduleCell day={m.schedule[day]} colored />
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function PrintView({
  jobs,
  groups,
  employees,
  archiveLabel,
}: {
  jobs: PrintJobItem[];
  groups: GroupDto[];
  employees: Employee[];
  archiveLabel?: string;
}) {
  if (!jobs || jobs.length === 0) return null;

  const printedAt = new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());

  // Expand copies into individual printable pages
  const pages: { id: string; job: PrintJobItem }[] = [];
  for (const job of jobs) {
    for (let i = 0; i < job.copies; i++) {
      pages.push({ id: `${job.key}-${i}`, job });
    }
  }

  return (
    <div className="print-only">
      {pages.map(({ id, job }) => (
        <PrintSinglePage
          key={id}
          job={job}
          groups={groups}
          employees={employees}
          archiveLabel={archiveLabel}
          printedAt={printedAt}
        />
      ))}
    </div>
  );
}
