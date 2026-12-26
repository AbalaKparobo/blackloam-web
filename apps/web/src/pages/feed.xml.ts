import type { APIRoute } from "astro";
import { company } from "../content/site";
import { logEntries, paperPages, reportList } from "../lib/farm";

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
/** Midnight in Lagos, in the form RSS wants. */
const rssDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toUTCString().replace("GMT", "+0100");

export const GET: APIRoute = async ({ site }) => {
  const absolute = (path: string) => new URL(path, site).href;
  // Feed readers have no base address, so links in the text must be complete.
  const complete = (html: string) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${absolute("/")}`);

  const items = [
    ...(await logEntries()).map((e) => ({ date: e.data.date, path: `/log/${e.data.date}`, title: e.data.title, text: complete(e.rendered?.html ?? "") })),
    ...(await reportList()).map((r) => ({ date: r.data.publishedOn ?? "", path: `/reports/${r.data.number}`, title: `Report ${r.data.number}: ${r.data.headline}`, text: escape(r.data.summary) })),
    ...(await paperPages()).map((p) => ({ date: p.data.publishedOn ?? "", path: `/papers/${p.data.number}`, title: `Paper ${p.data.number}: ${p.data.question}`, text: escape(p.data.summary) })),
  ]
    .filter((item) => item.date) // a draft in `pnpm dev` may have no date yet
    .sort((a, b) => b.date.localeCompare(a.date));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escape(company.shortName)} farm log and reports</title>
<link>${absolute("/log")}</link>
<description>What we plant, what we lose and what we earn at Blackloam, a pepper farm in Asaba.</description>
<language>en-NG</language>
<atom:link href="${absolute("/feed.xml")}" rel="self" type="application/rss+xml"/>
${items
  .map((i) => `<item>
<title>${escape(i.title)}</title>
<link>${absolute(i.path)}</link>
<guid>${absolute(i.path)}</guid>
<pubDate>${rssDate(i.date)}</pubDate>
<description>${escape(i.text)}</description>
</item>`)
  .join("\n")}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
