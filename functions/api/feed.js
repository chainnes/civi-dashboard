// GET /api/feed?name=news|directory|law_refs|kpis -> latest rows from Supabase (read-only, RLS "public read").
// Directory events are limited to Asia/Manila today or later (end_date, otherwise starts_at).
import { json, configured, sb, fail } from "../_lib.js";
import { directoryFeedPath, isUpcomingEvent } from "../../js/event-dates.js";
const Q = { news: "news_items?select=source,title,link,published_at,summary,topics,regions,sentiment&order=published_at.desc&limit=150",
  law_refs: "law_refs?select=source,kind,number,title,enacted,url&order=id.desc&limit=500",
  kpis: "kpis?select=day,name,value,unit,method,source&order=day.desc&limit=50" };
export async function onRequestGet({ request, env }) {
  const name = new URL(request.url).searchParams.get("name");
  if (name !== "directory" && !Q[name]) return json({ error: "unknown feed" }, 400);
  if (!configured(env)) return json({ error: "supabase_not_configured" }, 503);
  try {
    const path = name === "directory" ? directoryFeedPath() : Q[name];
    const items = await sb(env, path);
    return json({ source: "supabase", items: name === "directory" ? items.filter(row => isUpcomingEvent(row)) : items });
  } catch (e) { return fail(e); }
}
