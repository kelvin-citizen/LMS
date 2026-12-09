/** Dates on the public website, in Ghana time: "15 January 2027". */
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Accra" });
const dayShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Accra" });

/** A date-time or a YYYY-MM-DD date. Plain dates are read as that day, not shifted by time zone. */
function toDate(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);
}

export function siteDate(value: string) {
  return day.format(toDate(value));
}

/** "28 Sep" or "28 Sep – 2 Oct". */
export function siteDateRange(start: string, end: string | null) {
  const from = dayShort.format(toDate(start));
  return end && end !== start ? `${from} – ${dayShort.format(toDate(end))}` : from;
}
