"use server";

import { z } from "zod";

export type ContactState = { ok: boolean; code?: "sent" | "invalid" | "rate_limited" | "not_configured" | "error"; fields?: string[] };

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().regex(/^[0-9+() -]{6,25}$/).optional().or(z.literal("")),
  topic: z.enum(["general", "admissions", "academic", "partnerships", "media", "other"]),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(0).optional(),
});

export async function submitContactAction(_prev: ContactState, form: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(["name", "email", "phone", "topic", "subject", "message", "website"].map((k) => [k, String(form.get(k) ?? "")]));
  if (raw.website) return { ok: true, code: "sent" };
  const parsed = schema.safeParse({ ...raw, website: undefined });
  if (!parsed.success) return { ok: false, code: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  const v = parsed.data;
  const { mutate, newId } = await import("@/server/demo/store");
  const limited = await mutate((s) => {
    const list = (s.data.contact_messages ??= []);
    const hour = Date.now() - 3600_000;
    if (list.filter((m) => m.email === v.email && Date.parse(String(m.receivedAt)) > hour).length >= 5) return true;
    list.unshift({
      id: newId("msg"), name: v.name, email: v.email, phone: v.phone || null, topic: v.topic,
      subject: v.subject, message: v.message, status: "new", receivedAt: new Date().toISOString(), archived: false,
    });
    return false;
  });
  return limited ? { ok: false, code: "rate_limited" } : { ok: true, code: "sent" };
}