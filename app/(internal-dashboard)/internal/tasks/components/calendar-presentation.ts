import { calendarCells, isDateInCalendarMonth } from "./calendar-contract";

export type CalendarPresentation = "month" | "week" | "agenda";
export type CalendarWeekSelection = {month: string; index: number} | null;
export const CALENDAR_PRESENTATIONS = ["month", "week", "agenda"] as const;

export function groupCalendarTasks<T>(month: string, tasks: readonly T[], dateFor: (task: T) => unknown) {
  const cells = calendarCells(month); // Validate month even for an empty result.
  const groups = new Map<string, T[]>();
  let invalid = 0;
  for (const task of tasks) {
    const date = dateFor(task);
    if (!isDateInCalendarMonth(date, month)) { invalid++; continue; }
    const rows = groups.get(date) ?? [];
    rows.push(task);
    groups.set(date, rows);
  }
  return { cells, groups, invalid };
}

export function initialCalendarWeek(cells: readonly (string | null)[], today: string) {
  const index = cells.indexOf(today);
  return index < 0 ? 0 : Math.floor(index / 7);
}

export function selectedCalendarWeek(cells: readonly (string | null)[], month: string, today: string, selection: CalendarWeekSelection) {
  const count = Math.ceil(cells.length / 7);
  const index = selection?.month === month ? selection.index : initialCalendarWeek(cells, today);
  return Number.isSafeInteger(index) ? Math.max(0, Math.min(count - 1, index)) : 0;
}

export function calendarPresentationCells<T>(cells: readonly (string | null)[], groups: ReadonlyMap<string, readonly T[]>, mode: CalendarPresentation, week: number) {
  const indexed = cells.map((date, index) => ({date, index}));
  if (mode === "week") return indexed.slice(week * 7, (week + 1) * 7);
  if (mode === "agenda") return indexed.filter(cell => cell.date !== null && (groups.get(cell.date)?.length ?? 0) > 0);
  return indexed;
}

export function calendarVisibleSummary<T>(cells: readonly {date: string | null}[], groups: ReadonlyMap<string, readonly T[]>) {
  let tasks = 0, days = 0;
  for (const cell of cells) {
    const count = cell.date === null ? 0 : (groups.get(cell.date)?.length ?? 0);
    tasks += count;
    if (count > 0) days++;
  }
  return { tasks, days };
}

export function calendarWeekLabel(cells: readonly (string | null)[], week: number) {
  const dates = cells.slice(week * 7, (week + 1) * 7).filter((date): date is string => date !== null);
  if (!dates.length) return "—";
  const format = (date: string) => new Intl.DateTimeFormat("id-ID", {day:"numeric", month:"short", timeZone:"UTC"}).format(new Date(`${date}T00:00:00Z`));
  return dates.length === 1 ? format(dates[0]) : `${format(dates[0])} – ${format(dates[dates.length - 1])}`;
}
