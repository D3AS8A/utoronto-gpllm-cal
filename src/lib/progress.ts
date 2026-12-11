import { MONTHS, SEASON_ORDER, type SeasonKey } from './calendar-data';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ProgramWeek {
  n: number;
  /** ISO date of the week's Sunday and Saturday */
  start: string;
  end: string;
  /** e.g. "Oct 11 – 17" or "Dec 27 – Jan 2" */
  range: string;
}

export interface ProgramTerm {
  season: SeasonKey;
  weeks: ProgramWeek[];
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Every marked day in the schedule, in order */
function markedDates(): Date[] {
  return MONTHS.flatMap((m) =>
    Object.keys(m.marks)
      .map(Number)
      .sort((a, b) => a - b)
      .map((day) => new Date(Number(m.year), MONTH_NAMES.indexOf(m.name), day)),
  );
}

/** First and last scheduled days of the program */
export function programSpan(): { first: Date; last: Date } {
  const dates = markedDates();
  return { first: dates[0], last: dates[dates.length - 1] };
}

/**
 * Sunday-to-Saturday weeks covering the program, grouped by term. A week
 * belongs to the term its Sunday falls in, so the week spanning New Year
 * stays with fall
 */
export function programTerms(): ProgramTerm[] {
  const { first, last } = programSpan();
  const seasonOf = (d: Date) =>
    MONTHS.find((m) => Number(m.year) === d.getFullYear() && m.name === MONTH_NAMES[d.getMonth()])?.season;

  const terms: ProgramTerm[] = SEASON_ORDER.map((season) => ({ season, weeks: [] }));
  let sunday = addDays(first, -first.getDay());
  let n = 1;
  while (sunday <= last) {
    const saturday = addDays(sunday, 6);
    const range = sunday.getMonth() === saturday.getMonth()
      ? `${SHORT[sunday.getMonth()]} ${sunday.getDate()} – ${saturday.getDate()}`
      : `${SHORT[sunday.getMonth()]} ${sunday.getDate()} – ${SHORT[saturday.getMonth()]} ${saturday.getDate()}`;
    const season = seasonOf(sunday) ?? terms.findLast((t) => t.weeks.length)?.season ?? SEASON_ORDER[0];
    terms.find((t) => t.season === season)!.weeks.push({ n: n++, start: iso(sunday), end: iso(saturday), range });
    sunday = addDays(sunday, 7);
  }
  return terms.filter((t) => t.weeks.length);
}
