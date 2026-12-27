"use server";

import { getActingUser, userCan } from "@/server/auth";
import { canOpen } from "@/lib/portal-access";

export type NotificationItem = {
  id: string;
  kind: string;
  title_en: string;
  title_ar: string;
  body_en: string | null;
  body_ar: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

const CONTENT_KEYS: [string, string, string][] = [
  ["news", "News item", "خبر"], ["events", "Event", "فعالية"], ["pages", "Page", "صفحة"],
  ["academic_documents", "Document", "وثيقة"], ["partnerships", "Partnership", "شراكة"],
  ["student_activities", "Student activity", "نشاط طلابي"], ["research_projects", "Research project", "مشروع بحثي"],
  ["units", "Unit or centre", "وحدة أو مركز"],
];

async function demoNotifications(): Promise<NotificationItem[]> {
  const user = await getActingUser();
  if (!user?.role) return [];
  const { readState } = await import("@/server/demo/store");
  const st = await readState();
  const readAt = (st.data.__notification_reads ?? []).find((r) => r.userId === user.id && r.workspace === user.workspace.key)?.at as string | undefined;
  const out: NotificationItem[] = [];
  const now = new Date().toISOString();
  const norm = (v: unknown) => (typeof v === "string" ? v.replace(/^dept-/, "") : null);
  for (const [key, en, ar] of CONTENT_KEYS) {
    if (!userCan(user, key, "approve")) continue;
    const pending = (st.data[key] ?? []).filter((r) => r.status === "under_review" && !r.archived
      && (!r.departmentId || !user.departmentId || userCan(user, key, "approve", { departmentId: norm(r.departmentId) })));
    for (const r of pending.slice(0, 3)) {
      const title = (r.title ?? r.name) as { en?: string; ar?: string } | undefined;
      out.push({
        id: `${key}:${r.id}`, kind: "approval",
        title_en: `${en} awaiting your approval`, title_ar: `${ar} بانتظار اعتمادك`,
        body_en: title?.en ?? null, body_ar: title?.ar ?? title?.en ?? null,
        link: canOpen(user.permissions, user.role, "college", "cms") ? `/portal/college/cms?section=${key}&id=${r.id}` : null,
        read_at: null, created_at: String(r.updatedAt ?? r.createdAt ?? now),
      });
    }
  }
  for (const t of (st.data.tasks ?? []).filter((x) => x.assigneeId === user.id && x.status !== "done" && !x.archived).slice(0, 3)) {
    const title = t.title as { en?: string; ar?: string } | undefined;
    out.push({
      id: `task:${t.id}`, kind: "task", title_en: "Task assigned to you", title_ar: "مهمة مسندة إليك",
      body_en: title?.en ?? null, body_ar: title?.ar ?? title?.en ?? null,
      link: "/portal/dashboard", read_at: null, created_at: String(t.createdAt ?? now),
    });
  }
  if (userCan(user, "evidence", "view")) {
    for (const e of (st.data.evidence ?? []).filter((x) => (x.responsibleId === user.id || x.ownerId === user.id) && (x.status === "draft" || x.status === "returned")).slice(0, 3)) {
      const title = e.title as { en?: string; ar?: string } | undefined;
      out.push({
        id: `evidence:${e.id}`, kind: "evidence", title_en: "Evidence needs your input", title_ar: "دليل يحتاج إلى إجراء منك",
        body_en: title?.en ?? null, body_ar: title?.ar ?? title?.en ?? null,
        link: "/portal/quality/review", read_at: null, created_at: String(e.updatedAt ?? e.createdAt ?? now),
      });
    }
  }
  return out
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((n) => ({ ...n, read_at: readAt && readAt >= n.created_at ? readAt : null }));
}

export async function listMyNotifications(): Promise<NotificationItem[]> {
  return demoNotifications();
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await getActingUser();
  if (!user) return;
  const { mutate } = await import("@/server/demo/store");
  await mutate((s) => {
    const list = (s.data.__notification_reads ??= []);
    const row = list.find((r) => r.userId === user.id && r.workspace === user.workspace.key);
    const at = new Date().toISOString();
    if (row) row.at = at; else list.push({ userId: user.id, workspace: user.workspace.key, at });
  });
}