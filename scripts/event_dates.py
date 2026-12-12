"""Upcoming-event dates in Asia/Manila (UTC+8). Same rule as js/event-dates.js.

An event is upcoming when its end day (end_date / ends_at / end_at, otherwise
date / start_date / starts_at / time) is on or after today's Manila calendar day.
"""
import datetime as dt

MANILA = dt.timezone(dt.timedelta(hours=8))
END_KEYS = ("end_date", "ends_at", "end_at")
START_KEYS = ("date", "start_date", "starts_at", "time")


def manila_today(now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=dt.timezone.utc)
    return now.astimezone(MANILA).date()


def manila_day(value):
    if value is None or value == "":
        return None
    if isinstance(value, dt.datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=MANILA)
        return value.astimezone(MANILA).date()
    if isinstance(value, dt.date):
        return value
    s = str(value).strip()
    if len(s) == 10 and s[4] == "-" and s[7] == "-":
        return dt.date.fromisoformat(s)
    s2 = s.replace("Z", "+00:00")
    try:
        parsed = dt.datetime.fromisoformat(s2)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=MANILA)
    return parsed.astimezone(MANILA).date()


def _is_event(item):
    if not isinstance(item, dict):
        return False
    if item.get("kind") in ("news", "hazard"):
        return False
    if item.get("kind") == "event" or item.get("type") == "event":
        return True
    if item.get("kind") == "user" or item.get("stype") == "User-submitted":
        return False
    dated = any(item.get(k) for k in END_KEYS + START_KEYS)
    return bool(dated and item.get("cat") in ("Events & activities", "Community Events"))


def event_end_day(item):
    if not isinstance(item, dict):
        return None
    for key in END_KEYS:
        if item.get(key):
            day = manila_day(item[key])
            if day:
                return day
    for key in START_KEYS:
        if item.get(key):
            day = manila_day(item[key])
            if day:
                return day
    return None


def is_upcoming(item, today=None, event=False):
    today = today or manila_today()
    row = item
    if event and isinstance(item, dict) and item.get("type") != "event" and item.get("kind") != "event":
        row = {**item, "type": "event"}
    if not _is_event(row):
        return True
    end = event_end_day(row)
    if end is None:
        return False
    return end >= today
