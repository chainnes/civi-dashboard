import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  manilaDayOf, manilaDayStartIso, isUpcomingEvent, filterUpcoming, eventEndDay,
  rollPrototypeEvents, freshPrototypeEvents, freshenDataFile, directoryFeedPath, isEventRecord
} from "../js/event-dates.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = "2026-12-12";

test("Manila calendar day treats UTC+8 midnight as the date boundary", () => {
  assert.equal(manilaDayOf("2026-12-11T15:59:59.000Z"), "2026-12-11");
  assert.equal(manilaDayOf("2026-12-11T16:00:00.000Z"), "2026-12-12");
  assert.equal(manilaDayOf("2026-12-12"), "2026-12-12");
  assert.equal(manilaDayOf("2026-12-11T23:30"), "2026-12-11");
  assert.equal(manilaDayOf("2026-12-12T00:30"), "2026-12-12");
  assert.equal(manilaDayStartIso(TODAY), "2026-12-11T16:00:00.000Z");
});

test("past-date filter: yesterday out, today and future in, multi-day by end day", () => {
  const yesterday = { kind: "event", title: "yesterday", time: "2026-12-11T15:00:00.000Z" };
  const todayEarly = { kind: "event", title: "today", time: "2026-12-11T16:00:00.000Z" };
  const future = { kind: "event", title: "future", date: "2026-12-20" };
  const endsToday = { kind: "event", title: "ends today", start_date: "2026-12-10", end_date: "2026-12-12" };
  const endsLater = { type: "event", title: "ends later", starts_at: "2026-12-01T02:00:00.000Z", end_date: "2026-12-18" };
  const ended = { kind: "event", title: "ended", date: "2026-12-09", end_date: "2026-12-11" };
  const news = { kind: "news", title: "old news", cat: "Community Events", time: "2020-01-01T00:00:00.000Z" };
  const rows = [yesterday, todayEarly, future, endsToday, endsLater, ended, news];
  assert.equal(isUpcomingEvent(yesterday, TODAY), false);
  assert.equal(isUpcomingEvent(todayEarly, TODAY), true);
  assert.equal(isUpcomingEvent(future, TODAY), true);
  assert.equal(isUpcomingEvent(endsToday, TODAY), true);
  assert.equal(isUpcomingEvent(endsLater, TODAY), true);
  assert.equal(isUpcomingEvent(ended, TODAY), false);
  assert.equal(isUpcomingEvent(news, TODAY), true);
  const kept = filterUpcoming(rows, TODAY).map(i => i.title);
  assert.deepEqual(kept, ["today", "future", "ends today", "ends later", "old news"]);
});

test("category counts use the same upcoming set as the rows that would render", () => {
  const rows = [
    { kind: "news", cat: "Health", region: "NCR", time: "2020-01-01T00:00:00.000Z" },
    { kind: "event", cat: "Community Events", region: "NCR", time: "2026-12-11T10:00:00.000Z" },
    { kind: "event", cat: "Community Events", region: "NCR", time: "2026-12-12T02:00:00.000Z" },
    { kind: "event", cat: "Community Events", region: "Visayas", start_date: "2026-12-08", end_date: "2026-12-12" },
    { kind: "event", cat: "Community Events", region: "NCR", start_date: "2026-12-01", end_date: "2026-12-20" }
  ];
  const shown = filterUpcoming(rows, TODAY);
  const counts = {};
  for (const item of shown) counts[item.cat] = (counts[item.cat] || 0) + 1;
  assert.equal(counts["Community Events"], 3);
  assert.equal(counts.Health, 1);
  assert.equal(shown.filter(i => i.region === "NCR" && i.kind === "event").length, 2);
  assert.equal(shown.length, 4);
});

test("prototype events roll forward onto today and keep their spacing", () => {
  const items = [
    { kind: "event", title: "first", time: "2026-10-29T10:00:00.000Z" },
    { kind: "event", title: "later", time: "2026-11-03T10:00:00.000Z", end_date: "2026-11-05" },
    { kind: "news", title: "story", time: "2026-10-29T10:00:00.000Z" }
  ];
  const rolled = rollPrototypeEvents(items, TODAY);
  assert.equal(rolled[2].time, items[2].time);
  assert.equal(eventEndDay(rolled[0]), TODAY);
  assert.equal(rolled[0].time, "2026-12-12T10:00:00.000Z");
  assert.equal(manilaDayOf(rolled[1].time), "2026-12-17");
  assert.equal(eventEndDay(rolled[1]), "2026-12-19");
  const already = [{ kind: "event", time: "2026-12-20T10:00:00.000Z" }];
  assert.equal(rollPrototypeEvents(already, TODAY)[0].time, already[0].time);
});

test("a stale snapshot opened months later is entirely upcoming", () => {
  const stale = [
    { kind: "event", title: "a", time: "2026-10-29T01:00:00.000Z" },
    { kind: "event", title: "b", starts_at: "2026-11-06T09:00:00.000Z" },
    { kind: "news", title: "n", time: "2026-10-29T01:00:00.000Z" }
  ];
  const far = "2030-06-01";
  const fresh = freshPrototypeEvents(stale, far);
  assert.equal(fresh.length, 3);
  const events = fresh.filter(isEventRecord);
  assert.equal(events.length, 2);
  for (const item of events) assert.ok(eventEndDay(item) >= far, eventEndDay(item));
  assert.equal(eventEndDay(events[0]), far);
  assert.equal(fresh.find(i => i.kind === "news").time, stale[2].time);
});

test("bundled prototype files freshen to upcoming events without dropping other rows", async () => {
  const today = "2035-01-01";
  for (const name of ["map_items", "events", "directory", "directory_hub"]) {
    const payload = JSON.parse(await readFile(path.join(root, "data", `${name}.json`), "utf8"));
    const beforeEvents = payload.items.filter(isEventRecord).length;
    const other = payload.items.filter(i => !isEventRecord(i)).length;
    assert.ok(beforeEvents > 0, name);
    const fresh = freshenDataFile(name, payload, today);
    const events = fresh.items.filter(isEventRecord);
    assert.equal(events.length, beforeEvents, name);
    assert.equal(fresh.items.filter(i => !isEventRecord(i)).length, other, name);
    for (const item of events) assert.ok(eventEndDay(item) >= today, `${name} ${item.title || item.name} ${eventEndDay(item)}`);
  }
});

test("directory feed query starts at Manila midnight and keeps non-events", () => {
  const path = directoryFeedPath(TODAY);
  assert.match(path, /starts_at\.gte\.2026-12-11T16:00:00\.000Z/);
  assert.match(path, /end_date\.gte\.2026-12-11T16:00:00\.000Z/);
  assert.match(path, /type\.neq\.event/);
  assert.match(path, /end_date/);
});
