// Public content rules for blackloam.org. A broken entry fails the build,
// so the last good version of the site stays live.
import { defineCollection } from "astro:content";
import { glob, file } from "astro/loaders";
import { z } from "astro/zod";

/** Calendar date in Lagos, YYYY-MM-DD. Kept as text so time zones can't shift it. */
const day = z
  .string("Use YYYY-MM-DD, in quotes")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD, in quotes")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Not a real date");
const status = z.enum(["draft", "published"]);
const count = z.number().int().nonnegative();
const naira = z.number().nonnegative();

const log = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/log" }),
  schema: ({ image }) =>
    z
      .object({
        date: day,
        title: z.string().min(5).max(90),
        status,
        unit: z.string().optional(),
        counts: z
          .array(
            z
              .object({
                variety: z.string(),
                sown: count.optional(),
                emerged: count.optional(),
                lost: count.optional(),
                healthy: count.optional(),
              })
              .strict()
              .refine((c) => c.emerged === undefined || c.sown === undefined || c.emerged <= c.sown, "emerged is more than sown")
              .refine((c) => c.healthy === undefined || c.emerged === undefined || c.healthy <= c.emerged - (c.lost ?? 0), "healthy is more than emerged minus lost"),
          )
          .default([]),
        photo: z
          .object({
            src: image(),
            alt: z.string().min(8),
            facesCleared: z.literal(true), // no faces, or everyone shown agreed
          })
          .strict()
          .optional(),
      })
      .strict(),
});

const reports = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/reports" }),
  schema: z
    .object({
      number: z.string().regex(/^\d{3}$/),
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      status,
      publishedOn: day.optional(),
      headline: z.string().min(5).max(80),
      summary: z.string().min(20).max(320),
      results: z
        .array(
          z
            .object({ job: z.string(), plan: z.string(), happened: z.string(), result: z.enum(["done", "late", "missed"]) })
            .strict(),
        )
        .min(1),
      money: z
        .object({
          asOf: day,
          spent: z.array(z.object({ label: z.string(), amount: naira.nullable() }).strict()).min(1),
          owed: naira.nullable(),
          earned: naira.nullable(),
        })
        .strict(),
      next: z.array(z.string()).min(1),
      corrections: z
        .array(z.object({ date: day, what: z.string(), was: z.string(), now: z.string(), why: z.string() }).strict())
        .default([]),
    })
    .strict()
    .superRefine((r, ctx) => {
      if (r.status !== "published") return;
      if (!r.publishedOn) ctx.addIssue({ code: "custom", path: ["publishedOn"], message: "A published report needs publishedOn" });
      const amounts = [...r.money.spent.map((l) => l.amount), r.money.owed, r.money.earned];
      if (amounts.some((a) => a === null))
        ctx.addIssue({ code: "custom", path: ["money"], message: "A published report can't have a blank amount" });
    }),
});

const papers = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/papers" }),
  schema: z
    .object({
      number: z.string().regex(/^\d{2}$/),
      question: z.string().min(10),
      summary: z.string().min(20),
      // waiting: shown as a card only. published: gets its own page.
      status: z.enum(["draft", "waiting", "published"]),
      publishedOn: day.optional(),
    })
    .strict()
    .refine((p) => p.status !== "published" || p.publishedOn, "A published paper needs publishedOn"),
});

const farm = defineCollection({
  loader: file("./src/content/farm.json"),
  schema: z
    .object({
      updated: day,
      unit: z.object({ id: z.string(), name: z.string(), startDate: day }).strict(),
      headline: z.string(),
      intro: z.string(),
      milestones: z.array(z.object({ name: z.string(), when: z.string(), done: z.boolean() }).strict()),
      today: z.array(
        z.object({ what: z.string(), where: z.string(), status: z.enum(["sown", "next", "late", "building", "not-started", "done"]) }).strict(),
      ),
      // What each plot in the mark stands for. `colour` is a brand token name.
      plots: z.array(z.object({ name: z.string(), note: z.string(), colour: z.enum(["habanero", "yolk", "water"]) }).strict()),
      openProblems: z.array(z.object({ id: z.string(), title: z.string(), note: z.string(), since: day, fixedOn: day.optional() }).strict()),
    })
    .strict(),
});

export const collections = { log, reports, papers, farm };
