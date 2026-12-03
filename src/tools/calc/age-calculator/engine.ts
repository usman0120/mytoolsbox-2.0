import { err, num, type CalcDef } from "@/lib/calc/types";
export interface ComprehensiveAge {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  totalMonths: number;
  totalHours: number;
  totalMinutes: number;
  dayOfWeekBorn: string;
  nextBirthday: {
    daysUntil: number;
    dayOfWeek: string;
    turningAge: number;
    dateFormatted: string;
  };
  zodiac: {
    sign: string;
    symbol: string;
    element: string;
  };
}

const ZODIAC_SIGNS = [
  { sign: "Capricorn", symbol: "♑", element: "Earth", month: 1, day: 19 },
  { sign: "Aquarius", symbol: "♒", element: "Air", month: 2, day: 18 },
  { sign: "Pisces", symbol: "♓", element: "Water", month: 3, day: 20 },
  { sign: "Aries", symbol: "♈", element: "Fire", month: 4, day: 19 },
  { sign: "Taurus", symbol: "♉", element: "Earth", month: 5, day: 20 },
  { sign: "Gemini", symbol: "♊", element: "Air", month: 6, day: 20 },
  { sign: "Cancer", symbol: "♋", element: "Water", month: 7, day: 22 },
  { sign: "Leo", symbol: "♌", element: "Fire", month: 8, day: 22 },
  { sign: "Virgo", symbol: "♍", element: "Earth", month: 9, day: 22 },
  { sign: "Libra", symbol: "♎", element: "Air", month: 10, day: 22 },
  { sign: "Scorpio", symbol: "♏", element: "Water", month: 11, day: 21 },
  { sign: "Sagittarius", symbol: "♐", element: "Fire", month: 12, day: 21 },
  { sign: "Capricorn", symbol: "♑", element: "Earth", month: 12, day: 31 },
];

function getZodiac(month: number, day: number) {
  for (const z of ZODIAC_SIGNS) {
    if (month < z.month || (month === z.month && day <= z.day)) {
      return z;
    }
  }
  return ZODIAC_SIGNS[0];
}

export function calculateAge(birthDate: Date, targetDate: Date = new Date()): {
  years: number;
  months: number;
  days: number;
} {
  let years = targetDate.getFullYear() - birthDate.getFullYear();
  let months = targetDate.getMonth() - birthDate.getMonth();
  let days = targetDate.getDate() - birthDate.getDate();

  if (days < 0) {
    months--;
    const prevMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 0);
    days += prevMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  return { years: Math.max(0, years), months: Math.max(0, months), days: Math.max(0, days) };
}

export function calculateComprehensiveAge(
  birthDate: Date,
  asOfDate: Date = new Date()
): ComprehensiveAge {
  const basic = calculateAge(birthDate, asOfDate);

  const diffMs = Math.max(0, asOfDate.getTime() - birthDate.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = basic.years * 12 + basic.months;
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dayOfWeekBorn = daysOfWeek[birthDate.getDay()];

  // Next birthday calculation
  let nextBdayYear = asOfDate.getFullYear();
  let nextBdayDate = new Date(nextBdayYear, birthDate.getMonth(), birthDate.getDate());

  if (nextBdayDate < asOfDate) {
    nextBdayYear++;
    nextBdayDate = new Date(nextBdayYear, birthDate.getMonth(), birthDate.getDate());
  }

  const msToNext = nextBdayDate.getTime() - asOfDate.getTime();
  const daysUntil = Math.ceil(msToNext / (1000 * 60 * 60 * 24));
  const dayOfWeek = daysOfWeek[nextBdayDate.getDay()];
  const turningAge = nextBdayYear - birthDate.getFullYear();

  const zodiac = getZodiac(birthDate.getMonth() + 1, birthDate.getDate());

  return {
    ...basic,
    totalDays,
    totalWeeks,
    totalMonths,
    totalHours,
    totalMinutes,
    dayOfWeekBorn,
    nextBirthday: {
      daysUntil,
      dayOfWeek,
      turningAge,
      dateFormatted: nextBdayDate.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    },
    zodiac,
  };
}

export function dateDifference(
  d1: Date,
  d2: Date
): { years: number; months: number; days: number; totalDays: number } {
  const earlier = d1 < d2 ? d1 : d2;
  const later = d1 < d2 ? d2 : d1;
  const basic = calculateAge(earlier, later);
  const totalDays = Math.floor((later.getTime() - earlier.getTime()) / (1000 * 60 * 60 * 24));
  return { ...basic, totalDays };
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

const localDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

export const def: CalcDef = {
  fields: [
    { key: "birth", label: "Date of birth", type: "date", default: "1990-06-15" },
    { key: "asOf", label: "Age on", type: "date", default: "today", help: "Change this to see how old someone was, or will be, on another day." },
  ],
  compute: (v) => {
    const birth = localDate(v.birth as string);
    const asOf = localDate(v.asOf as string);
    if (!birth || !asOf) return err("Enter both dates.");
    if (birth > asOf) return err("The date of birth must be before the other date.");
    const a = calculateComprehensiveAge(birth, asOf);
    const part = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
    return {
      primary: { label: "Age", value: part(a.years, "year"), sub: `${part(a.months, "month")}, ${part(a.days, "day")}` },
      rows: [
        { label: "Total months", value: num(a.totalMonths, 0) },
        { label: "Total weeks", value: num(a.totalWeeks, 0) },
        { label: "Total days", value: num(a.totalDays, 0) },
        { label: "Total hours", value: num(a.totalHours, 0) },
        { label: "Born on a", value: a.dayOfWeekBorn },
        { label: "Next birthday", value: `${a.nextBirthday.dateFormatted} (${a.nextBirthday.dayOfWeek}), in ${part(a.nextBirthday.daysUntil, "day")}, turning ${a.nextBirthday.turningAge}` },
        { label: "Zodiac sign", value: `${a.zodiac.symbol} ${a.zodiac.sign} (${a.zodiac.element})` },
      ],
    };
  },
  method: "Whole years and months are counted from the birth date, then the leftover days. Totals count full days between the two dates.",
};
