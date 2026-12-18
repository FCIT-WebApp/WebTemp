"use server";

import { z } from "zod";
import { getActingUser, userCan } from "@/server/auth";
import { DEMO_PERSONAS } from "@/lib/demo-personas";

export type HistoryEntry = { at: string; from: string | null; to: string | null; by: string | null; byName?: string | null; note?: string | null; kind: string };
export type Person = { id: string; name: { en: string; ar: string }; title: { en: string; ar: string } | null; departmentId: string | null; role: string | null };

type Fail = { ok: false; error: string };

export async function listDirectory(): Promise<Person[]> {
  if (!(await getActingUser())) return [];
  return DEMO_PERSONAS.map((p) => ({
    id: p.id,
    name: p.name,
    title: p.title.en ? p.title : null,
    departmentId: p.departmentId,
    role: p.assignments[0]?.role ?? null,
  }));
}

export async function getEvidenceHistory(_evidenceId: string): Promise<HistoryEntry[]> {
  return [];
}

export async function addEvidenceComment(_evidenceId: string, _comment: string): Promise<{ ok: true } | Fail> {
  return { ok: false, error: "not available in demonstration mode" };
}

const measurementSchema = z.object({
  period: z.string().trim().min(2).max(40),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  actual: z.number().finite(),
  note: z.string().max(1000).optional(),
});

export async function recordKpiMeasurement(kpiId: string, _input: z.input<typeof measurementSchema>): Promise<{ ok: true; id: string } | Fail> {
  void kpiId;
  const user = await getActingUser();
  if (!user) return { ok: false, error: "not signed in" };
  if (!userCan(user, "kpis", "create") && !userCan(user, "kpis", "edit")) return { ok: false, error: "permission_denied:kpis" };
  return { ok: false, error: "not available in demonstration mode" };
}

export async function registerEvidenceFile(_evidenceId: string, _file: { path: string; name: string; size: number; mime: string }): Promise<{ ok: true } | Fail> {
  return { ok: false, error: "not available in demonstration mode" };
}

export async function evidenceFileUrl(_evidenceId: string): Promise<string | null> {
  return null;
}