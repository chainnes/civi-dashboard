/* Upcoming events use the Asia/Manila calendar (UTC+8, no DST).
   An event stays visible when its end day — end_date / ends_at / end_at, otherwise
   date / start_date / starts_at / time — is today or later. Prototype JSON
   (map_items, events, directory, directory_hub) is rolled forward as a set so the
   earliest event lands on today and the gaps between events stay the same. */
const MANILA = "Asia/Manila";
const END_KEYS = ["end_date", "ends_at", "end_at"];
const START_KEYS = ["date", "start_date", "starts_at", "time"];
const DATE_KEYS = [...END_KEYS, ...START_KEYS];
export const PROTOTYPE_EVENT_FILES = ["map_items", "events", "directory", "directory_hub"];

export function manilaToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: MANILA, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function asToday(now) {
  if (typeof now === "string" && /^\d{4}-\d{2}-\d{2}$/.test(now)) return now;
  return manilaToday(now instanceof Date ? now : new Date());
}

export function manilaDayOf(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : manilaToday(value);
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : manilaToday(d);
  }
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const hasZone = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(s);
  const wall = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(s);
  if (wall && !hasZone) {
    const d = new Date(Date.UTC(+wall[1], +wall[2] - 1, +wall[3], +wall[4] - 8, +wall[5], wall[6] ? +wall[6] : 0));
    return manilaToday(d);
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : manilaToday(d);
}

function hasDate(item) {
  return DATE_KEYS.some(k => item[k] != null && item[k] !== "");
}

export function isEventRecord(item) {
  if (!item || typeof item !== "object") return false;
  if (item.kind === "news" || item.kind === "hazard") return false;
  if (item.kind === "event" || item.type === "event") return true;
  if (item.kind === "user" || item.stype === "User-submitted") return false;
  if (item.cat === "Events & activities" && hasDate(item)) return true;
  if (item.cat === "Community Events" && hasDate(item)) return true;
  return false;
}

export function eventEndDay(item) {
  if (!item) return null;
  for (const k of END_KEYS) {
    if (item[k] != null && item[k] !== "") {
      const day = manilaDayOf(item[k]);
      if (day) return day;
    }
  }
  for (const k of START_KEYS) {
    if (item[k] != null && item[k] !== "") {
      const day = manilaDayOf(item[k]);
      if (day) return day;
    }
  }
  return null;
}

export function isUpcomingEvent(item, today = manilaToday(), { event = false } = {}) {
  const row = event && item && item.type !== "event" && item.kind !== "event" ? { ...item, type: "event" } : item;
  if (!isEventRecord(row)) return true;
  const end = eventEndDay(row);
  if (!end) return false;
  return end >= asToday(today);
}

export function filterUpcoming(items, today = manilaToday()) {
  const day = asToday(today);
  return (items || []).filter(item => isUpcomingEvent(item, day));
}

export function manilaDayStartIso(now = new Date()) {
  const [y, m, d] = asToday(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - 8 * 3600000).toISOString();
}

export function directoryFeedPath(now = new Date()) {
  const start = manilaDayStartIso(now);
  return `directory?select=type,name,location,city,tags,roles,source,url,starts_at,end_date&or=(type.neq.event,starts_at.gte.${start},end_date.gte.${start})&limit=200`;
}

function addCalendarDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

function shiftValue(value, days) {
  if (value == null || value === "" || !days) return value;
  if (typeof value === "number" && Number.isFinite(value)) return value + days * 86400000;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return addCalendarDays(s, days);
  const hasZone = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(s);
  const wall = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?$/.exec(s);
  if (wall && !hasZone) {
    const d = new Date(Date.UTC(+wall[1], +wall[2] - 1, +wall[3], +wall[4] - 8, +wall[5], wall[6] ? +wall[6] : 0));
    return new Date(d.getTime() + days * 86400000).toISOString();
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return value;
  return new Date(d.getTime() + days * 86400000).toISOString();
}

function shiftEvent(item, days) {
  const next = { ...item };
  for (const k of DATE_KEYS) if (next[k] != null && next[k] !== "") next[k] = shiftValue(next[k], days);
  return next;
}

function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function rollPrototypeEvents(items, now = new Date()) {
  const today = asToday(now);
  const list = Array.isArray(items) ? items : [];
  const ends = [];
  for (const item of list) {
    if (!isEventRecord(item)) continue;
    const end = eventEndDay(item);
    if (end) ends.push(end);
  }
  ends.sort();
  if (!ends.length || ends[0] >= today) return list.slice();
  const shift = daysBetween(ends[0], today);
  return list.map(item => isEventRecord(item) ? shiftEvent(item, shift) : item);
}

export function freshPrototypeEvents(items, now = new Date()) {
  const today = asToday(now);
  return filterUpcoming(rollPrototypeEvents(items, today), today);
}

export function freshenDataFile(name, payload, now = new Date()) {
  if (!payload || !PROTOTYPE_EVENT_FILES.includes(name) || !Array.isArray(payload.items)) return payload;
  return { ...payload, items: freshPrototypeEvents(payload.items, now) };
}

const api = {
  manilaToday, manilaDayOf, isEventRecord, eventEndDay, isUpcomingEvent, filterUpcoming,
  rollPrototypeEvents, freshPrototypeEvents, freshenDataFile, manilaDayStartIso, directoryFeedPath,
  PROTOTYPE_EVENT_FILES
};
globalThis.CiviEventDates = api;
if (typeof document !== "undefined") document.dispatchEvent(new Event("civi:events-ready"));
