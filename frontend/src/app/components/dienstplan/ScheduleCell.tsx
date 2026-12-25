import { AlertTriangle } from "lucide-react";
import { DaySchedule, hasLongBlock, timeToMinutes } from "../../../types/dienstplan";

export function inRange(time: string, fromH: number, fromM: number, toH: number, toM: number): boolean {
  if (!time) return false;
  const mins = timeToMinutes(time);
  return mins >= fromH * 60 + fromM && mins <= toH * 60 + toM;
}

export function timeBg(time: string, colored: boolean): string {
  if (!colored || !time) return "";
  if (time === "07:00") return "bg-blue-100 rounded px-0.5";
  if (time === "17:00") return "bg-yellow-100 rounded px-0.5";
  if (inRange(time, 15, 45, 16, 59)) return "bg-green-100 rounded px-0.5";
  return "";
}

export function ScheduleCell({ day, colored = false }: { day: DaySchedule; colored?: boolean }) {
  const warn = hasLongBlock(day);
  const b1 = day.block1;
  const b2 = day.block2;
  const hasB1 = b1.start && b1.end;
  const hasB2 = b2.start && b2.end;
  if (!hasB1 && !hasB2) {
    return <span className="text-muted-foreground text-xs italic">–</span>;
  }
  return (
    <div className="flex flex-col gap-0.5">
      {warn && (
        <div className="flex items-center gap-1 text-amber-600 text-[10px] mb-0.5">
          <AlertTriangle size={10} /> &gt;6h Block
        </div>
      )}
      {hasB1 && (
        <span className="text-xs font-mono tabular-nums">
          <span className={timeBg(b1.start, colored)}>{b1.start}</span>
          {" – "}
          <span className={timeBg(b1.end, colored)}>{b1.end}</span>
        </span>
      )}
      {hasB2 && (
        <span className="text-xs font-mono tabular-nums text-muted-foreground">
          <span className={timeBg(b2.start, colored)}>{b2.start}</span>
          {" – "}
          <span className={timeBg(b2.end, colored)}>{b2.end}</span>
        </span>
      )}
    </div>
  );
}

export function TimeInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="time"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-[90px] px-1.5 py-0.5 rounded text-xs font-mono border border-border bg-input-background focus:outline-none focus:ring-1 focus:ring-ring"
    />
  );
}
