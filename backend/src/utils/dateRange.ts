const BANGKOK_TIME_ZONE = "Asia/Bangkok";

export function getBangkokDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BANGKOK_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addCalendarDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function startOfBangkokDay(date: string): Date {
  return new Date(`${date}T00:00:00.000+07:00`);
}

export function getBangkokDateRange(from: string, to: string) {
  return {
    gte: startOfBangkokDay(from),
    lt: startOfBangkokDay(addCalendarDays(to, 1)),
  };
}
