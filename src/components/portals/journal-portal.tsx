"use client";

import React, { useState } from "react";
import {
  Newspaper, BookMarked, Users, Quote, Eye, FileUp, CheckCircle2, ArrowRight, ExternalLink, BookOpen,
  FileText, Pencil, X,
} from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common, fmtDate, L, type StatusKey } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { SectionCard, StatusBadge, InitialAvatar, Chip, WorkflowSteps, InfoItem, DemoNote, EmptyState } from "@/components/platform/ui-bits";
import { CrudManager } from "@/components/platform/crud-manager";
import { issuesEntity, articlesEntity } from "@/components/platform/entity-schemas";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { journalInfo, editorialBoard, reviewersNote, reviewWorkflow, sampleSubmission, submissionGuidelines } from "@/lib/data/journal";

const TABS = [
  { value: "overview", label: { en: "Journal Overview", ar: "عن المجلة" } },
  { value: "board", label: { en: "Editorial Board", ar: "هيئة التحرير" } },
  { value: "issues", label: { en: "Issues & Articles", ar: "الأعداد والمقالات" } },
  { value: "submit", label: { en: "Submit Research", ar: "تقديم بحث" } },
];

export function JournalPortal({ page }: PortalProps) {
  const { t } = useLang();
  const active = TABS.some((x) => x.value === page) ? page : "overview";
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
        <div className="relative bg-gradient-to-br from-[#3E2F14] via-[#5A4520] to-[#17365D] px-6 py-8 text-white md:px-10">
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "22px 22px" }} />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-4">
                <span className="flex size-14 items-center justify-center rounded-xl border-2 border-gold bg-white/5">
                  <Newspaper className="size-7 text-gold" />
                </span>
                <div>
                  <p className="font-serif text-[22px] font-extrabold leading-tight">{journalInfo.shortName}</p>
                  <p className="text-[11px] font-semibold tracking-widest text-gold">
                    ISSN {journalInfo.issn} · e-ISSN {journalInfo.eissn}
                  </p>
                </div>
              </div>
              <h2 className="mt-4 text-xl font-extrabold leading-snug md:text-2xl">{t(journalInfo.name)}</h2>
              <p className="mt-2 text-[13px] text-white/70">
                {t(journalInfo.publisher)} · {journalInfo.founded} · {t(journalInfo.frequency)} · {t(journalInfo.access)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { v: `${journalInfo.stats.acceptanceRate}%`, l: { en: "Acceptance rate", ar: "نسبة القبول" } },
                { v: `${journalInfo.stats.avgReviewWeeks}w`, l: { en: "First decision", ar: "القرار الأول" } },
                { v: journalInfo.stats.submissions2026, l: { en: "Submissions 2026", ar: "تقديمات 2026" } },
                { v: `${(journalInfo.stats.downloads / 1000).toFixed(1)}k`, l: { en: "Downloads", ar: "تنزيلات" } },
              ].map((s, i) => (
                <div key={i} className="rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 backdrop-blur-sm">
                  <p className="text-xl font-extrabold tabular-nums text-gold">{s.v}</p>
                  <p className="text-[10.5px] font-medium text-white/65">{t(s.l)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <PortalTabs portal="journal" tabs={TABS} />
      <div className="pt-1">
        {active === "overview" && <OverviewPage />}
        {active === "board" && <BoardPage />}
        {active === "issues" && <IssuesPage />}
        {active === "submit" && <SubmitPage />}
      </div>
    </div>
  );
}

/* ================= Overview ================= */

function OverviewPage() {
  const { t } = useLang();
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <SectionCard title={{ en: "Aims & Scope", ar: "الأهداف والنطاق" }}>
          <p className="text-[13.5px] leading-[1.9] text-foreground/90">{t(journalInfo.scope)}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[
              { en: "Artificial Intelligence", ar: "الذكاء الاصطناعي" },
              { en: "Data Science", ar: "علم البيانات" },
              { en: "Cybersecurity", ar: "الأمن السيبراني" },
              { en: "Software Engineering", ar: "هندسة البرمجيات" },
              { en: "Information Systems", ar: "نظم المعلومات" },
              { en: "Computing Education", ar: "تعليم الحوسبة" },
            ].map((s, i) => (
              <span key={i} className="rounded-lg border border-gold/30 bg-gold/[0.06] px-3 py-2 text-center text-[12px] font-bold text-primary">
                {t(s)}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={{ en: "Indexing & Abstracting", ar: "الفهرسة والاستخلاص" }}>
          <ul className="space-y-2.5">
            {journalInfo.indexing.map((idx, i) => (
              <li key={i} className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12.5px] font-semibold">
                <BookOpen className="size-4 text-secondary" />
                {t(idx)}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-muted/40 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
            {t(reviewersNote)}
          </p>
        </SectionCard>
      </div>

      <SectionCard title={{ en: "Publication Guidelines", ar: "دليل النشر" }} description={{ en: "Author checklist before submission", ar: "قائمة الباحث قبل التقديم" }}>
        <ol className="grid gap-2.5 md:grid-cols-2">
          {submissionGuidelines.map((g, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12.5px]">
              <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-extrabold text-primary">{i + 1}</span>
              {t(g)}
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}

/* ================= Board ================= */

function BoardPage() {
  const { t } = useLang();
  return (
    <div className="space-y-5">
      <SectionCard title={{ en: "Editorial Board", ar: "هيئة التحرير" }} description={{ en: "Double-blind peer review coordinated by the editorial office", ar: "تحكيم مزدوج التعمية تنسقه إدارة التحرير" }}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {editorialBoard.map((m, i) => (
            <div key={i} className={cn("rounded-xl border p-4", i === 0 ? "border-gold/50 bg-gold/[0.05]" : "border-border bg-background")}>
              <div className="flex items-center gap-3">
                <InitialAvatar name={m.name} size={42} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold leading-tight">{t(m.name)}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-secondary">{t(m.role)}</p>
                </div>
              </div>
              <p className="mt-3 border-t border-border/70 pt-2.5 text-[11.5px] text-muted-foreground">
                {t(m.affiliation)} · {t(m.country)}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-lg bg-muted/40 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
          {t(L("Static roster — the editorial board has no collection key in this prototype, so board appointments stay outside the demo database.", "قائمة ثابتة — لا تملك هيئة التحرير مفتاح مجموعة بيانات في هذا النموذج، لذا تبقى التعيينات خارج قاعدة البيانات التجريبية."))}
        </p>
      </SectionCard>
    </div>
  );
}

/* ================= Issues ================= */

function IssuesPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const role = useRole();
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const issuesCol = useCollection("issues");
  const articlesCol = useCollection("articles");
  const canManageIssues = canAct(role ?? undefined, "edit", "issues");
  const canManageArticles = canAct(role ?? undefined, "edit", "articles");
  const canManage = canManageIssues || canManageArticles;

  const liveIssues: any[] = issuesCol.items;
  const issue = liveIssues.find((i: any) => i.id === (selectedId ?? liveIssues[0]?.id)) ?? liveIssues[0];
  const issueArticles: any[] = issue ? articlesCol.items.filter((a: any) => a.issueId === issue.id) : [];
  const totalCitations = issueArticles.reduce((a: number, x: any) => a + (x.citations ?? 0), 0);
  const articlesOf = (issId: string) => articlesCol.items.filter((a: any) => a.issueId === issId);

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.04] px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <BookMarked className="size-4 shrink-0 text-primary" />
            <p className="text-[12.5px] font-semibold text-foreground">
              {t(L("Editorial management — issues and article records are saved to the journal database and appear immediately.", "الإدارة التحريرية — تُحفظ الأعداد وسجلات المقالات في قاعدة بيانات المجلة وتظهر فوراً."))}
            </p>
          </div>
          <Button
            size="sm"
            variant={editMode ? "default" : "outline"}
            className="gap-1.5"
            onClick={() => setEditMode((s) => !s)}
          >
            {editMode ? <X className="size-4" /> : <Pencil className="size-4" />}
            {editMode ? t(L("Back to issues", "العودة إلى الأعداد")) : t(L("Manage issues", "إدارة الأعداد"))}
          </Button>
        </div>
      )}

      {editMode && canManage ? (
        <div className="space-y-6">
          {canManageIssues && <CrudManager entity={issuesEntity} />}
          {canManageArticles && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-primary" />
                <h3 className="text-[13px] font-extrabold text-foreground">
                  {t(L("Article records (linked to issues by issue id)", "سجلات المقالات (مرتبطة بالأعداد برمز العدد)"))}
                </h3>
              </div>
              <CrudManager entity={articlesEntity} />
            </div>
          )}
        </div>
      ) : liveIssues.length === 0 ? (
        <SectionCard title={{ en: "Issues & Articles", ar: "الأعداد والمقالات" }}>
          <EmptyState
            icon={BookMarked}
            title={L("No issues in the journal database", "لا توجد أعداد في قاعدة بيانات المجلة")}
            sub={L("Journal editors can create the first issue from the management view.", "يمكن لمحرري المجلة إنشاء أول عدد من شاشة الإدارة.")}
          />
        </SectionCard>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="space-y-3">
            {liveIssues.map((iss: any) => (
              <button
                key={iss.id}
                onClick={() => setSelectedId(iss.id)}
                className={cn(
                  "w-full rounded-xl border bg-card p-4 text-start shadow-sm transition-all",
                  iss.id === issue.id ? "border-primary ring-2 ring-primary/15" : "border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-br from-[#3E2F14] to-[#5A4520] text-gold">
                    <span className="text-[15px] font-extrabold leading-none">{iss.volume}</span>
                    <span className="text-[9px] font-bold">{t({ en: "VOL", ar: "مج" })} · {t({ en: "ISSUE", ar: "ع" })} {iss.issue}</span>
                  </div>
                  <div>
                    <p className="text-[12.5px] font-extrabold leading-snug">{t(iss.label)}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{articlesOf(iss.id).length} {t({ en: "articles", ar: "مقالاً" })} · {fmtDate(iss.date, lang)}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <SectionCard
            title={issue.label}
            description={`${issueArticles.length} ${t({ en: "articles", ar: "مقالاً" })} · ${totalCitations} ${t({ en: "citations", ar: "استشهاداً" })}`}
          >
            {issueArticles.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={L("No articles linked to this issue yet", "لا توجد مقالات مرتبطة بهذا العدد بعد")}
                sub={L("Submitted manuscripts appear here once they are linked to this issue.", "تظهر المخطوطات المقدمة هنا بمجرد ربطها بهذا العدد.")}
              />
            ) : (
              <ul className="space-y-3">
                {issueArticles.map((a: any) => (
                  <li key={a.id} className="rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/30">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-extrabold leading-snug">{t(a.title)}</p>
                        <p className="mt-1 text-[11.5px] text-muted-foreground">{t(a.authors)} · {t({ en: "Pages", ar: "الصفحات" })} {a.pages ?? "TBD"}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="outline">{a.type ? t(a.type) : "—"}</Badge>
                        {a.status && <StatusBadge status={a.status as StatusKey} />}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/70 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-primary">
                        <Quote className="size-3.5" /> DOI: {a.doi || "—"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <Quote className="size-3.5" /> {(a.citations ?? 0)} {t({ en: "citations", ar: "استشهادات" })}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <Eye className="size-3.5" /> {(a.views ?? 0).toLocaleString()} {t({ en: "views", ar: "مشاهدة" })}
                      </span>
                      <div className="ms-auto flex gap-1.5">
                        <Button variant="outline" size="sm" className="h-7 gap-1 text-[11px]" onClick={() => toast({ title: t({ en: "Opening PDF", ar: "فتح ملف PDF" }), description: a.doi || String(a.id) })}>
                          {t({ en: "PDF", ar: "PDF" })} <ExternalLink className="size-3" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}

/* ================= Submit ================= */

function SubmitPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const role = useRole();
  const issuesCol = useCollection("issues");
  const articlesCol = useCollection("articles");
  const canSubmit = canAct(role ?? undefined, "create", "articles");
  const activeIssues: any[] = issuesCol.items.filter((i: any) => i.status === "active");
  const issueOptions: any[] = activeIssues.length > 0 ? activeIssues : issuesCol.items;
  const [form, setForm] = useState({ title: "", authors: "", abstract: "", keywords: "", file: "", issueId: "" });
  const targetIssueId = form.issueId || (issueOptions[0]?.id ?? "");

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <SectionCard
          title={{ en: "Submit a Manuscript", ar: "تقديم مخطوطة" }}
          description={{ en: "Original research in computing and IT — double-blind peer review by at least two reviewers.", ar: "بحث أصلي في الحاسبات وتقنية المعلومات — تحكيم مزدوج التعمية من محكمين اثنين على الأقل." }}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const res = articlesCol.create("articles", {
                title: L(form.title, form.title),
                authors: L(form.authors, form.authors),
                abstract: L(form.abstract, form.abstract),
                keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean),
                status: "under_review",
                submittedAt: new Date().toISOString().slice(0, 10),
                issueId: targetIssueId,
                type: L("Original", "أصلي"),
                pages: "TBD",
                citations: 0,
                views: 0,
                ...(form.file ? { file: form.file } : {}),
              }, L(`Manuscript “${form.title}” submitted for peer review`, `تم تقديم مخطوطة «${form.title}» للتحكيم`));
              if (!res.ok) {
                toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
                return;
              }
              toast({
                title: t(L("Manuscript submitted", "تم تقديم المخطوطة")),
                description: t(L(
                  `Assigned ID ${res.id} — editorial screening within 3–5 days. The article now appears in the selected issue with “Under Review” status.`,
                  `مُنح الرقم ${res.id} — الفرز خلال 3–5 أيام. يظهر المقال الآن في العدد المحدد بحالة «قيد المراجعة».`
                )),
              });
              setForm({ title: "", authors: "", abstract: "", keywords: "", file: "", issueId: targetIssueId });
            }}
          >
            <div className="space-y-1.5">
              <Label>{t({ en: "Manuscript title", ar: "عنوان المخطوطة" })}</Label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t(L("Author(s)", "المؤلف/المؤلفون"))}</Label>
              <Input required value={form.authors} onChange={(e) => setForm({ ...form, authors: e.target.value })} placeholder="A. Hassan, M. Ezzat" />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Structured abstract (≤ 250 words)", ar: "ملخص منظم (≤ 250 كلمة)" })}</Label>
              <Textarea required rows={5} value={form.abstract} onChange={(e) => setForm({ ...form, abstract: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Keywords (up to 6, comma-separated)", ar: "الكلمات المفتاحية (حتى 6، مفصولة بفواصل)" })}</Label>
              <Input required value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="federated learning, privacy, healthcare" />
            </div>
            <div className="space-y-1.5">
              <Label>{t(L("Target issue", "العدد المستهدف"))}</Label>
              <Select value={targetIssueId} onValueChange={(v) => setForm({ ...form, issueId: v })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={issueOptions.length === 0 ? t(L("No issues available yet", "لا توجد أعداد متاحة بعد")) : t(L("Select an issue…", "اختر عدداً…"))} />
                </SelectTrigger>
                <SelectContent>
                  {issueOptions.map((i: any) => (
                    <SelectItem key={i.id} value={i.id}>{t(i.label)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10.5px] text-muted-foreground">
                {t(L("The submission is stored in the journal database and lands in the selected issue as “Under Review”.", "تُحفظ المخطوطة في قاعدة بيانات المجلة وتُدرج في العدد المحدد بحالة «قيد المراجعة»."))}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Manuscript file", ar: "ملف المخطوطة" })}</Label>
              <button
                type="button"
                onClick={() => setForm({ ...form, file: form.file ? "" : "manuscript-v1.docx" })}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-8 transition-colors",
                  form.file ? "border-success/50 bg-success/[0.06] text-success" : "border-border bg-background text-muted-foreground hover:border-primary/50"
                )}
              >
                <FileUp className="size-7" />
                <p className="text-[12.5px] font-semibold">{form.file || t({ en: "Upload in IUJCIT two-column template (DOCX/PDF, ≤ 20 MB)", ar: "ارفع بقالب المجلة ذي العمودين (DOCX/PDF، ≤ 20 ميجابايت)" })}</p>
              </button>
            </div>
            {!canSubmit && (
              <p className="rounded-lg border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-[11.5px] font-semibold text-warning">
                {t(L("Your current role cannot create article records — sign in as an academic staff member or an administrator; the data layer will reject other roles.", "دورك الحالي لا يتيح إنشاء سجلات مقالات — سجّل الدخول كعضو هيئة تدريس أو مدير؛ ترفض طبقة البيانات الأدوار الأخرى."))}
              </p>
            )}
            <div className="flex items-center justify-between border-t border-border pt-4">
              <p className="text-[11px] text-muted-foreground">{t({ en: "By submitting, authors confirm originality and ethics compliance.", ar: "بالتقديم يؤكد الباحثون الأصالة والالتزام بالأخلاقيات." })}</p>
              <Button type="submit" size="sm" className="gap-2 bg-gold text-primary hover:bg-gold/90">
                <CheckCircle2 className="size-4" /> {t({ en: "Submit manuscript", ar: "تقديم المخطوطة" })}
              </Button>
            </div>
          </form>
        </SectionCard>

        <div className="space-y-5">
          <SectionCard title={{ en: "Peer Review Workflow", ar: "مسار التحكيم" }}>
            <div className="space-y-4">
              {reviewWorkflow.map((w, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-extrabold text-primary">{i + 1}</span>
                    {i < reviewWorkflow.length - 1 && <span className="mt-1 h-6 w-px bg-border" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-[12.5px] font-bold">{t(w.step)} <span className="ms-1 font-medium text-muted-foreground">· {t(w.duration)}</span></p>
                    <p className="text-[11px] text-muted-foreground">{t(w.desc)}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title={{ en: "Sample Submission Tracking", ar: "تتبع تقديم نموذجي" }} description={sampleSubmission.id}>
            <div className="rounded-xl border border-border bg-background p-4">
              <p className="text-[12.5px] font-extrabold leading-snug">{t(sampleSubmission.title)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{t(sampleSubmission.author)} · {fmtDate(sampleSubmission.submitted, lang)}</p>
            </div>
            <ol className="relative mt-4 space-y-3 ps-5">
              <span className="absolute inset-y-2 start-[6px] w-px bg-border" />
              {sampleSubmission.timeline.map((tl, i) => (
                <li key={i} className="relative">
                  <span className={cn("absolute -start-5 top-0.5 size-3 rounded-full border-2 border-card", tl.done ? "bg-success" : "bg-muted-foreground/40")} />
                  <p className="text-[12px] font-bold">
                    {t(tl.label)}
                    <span className="ms-1.5 font-medium text-muted-foreground">{tl.date ? fmtDate(tl.date, lang) : t({ en: "pending", ar: "قادم" })}</span>
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {sampleSubmission.reviewers.map((r, i) => (
                <div key={i} className="rounded-lg border border-border bg-background px-3 py-2.5 text-center">
                  <p className="text-[11px] font-bold text-muted-foreground">{t({ en: `Reviewer ${r.code}`, ar: `المحكم ${r.code}` })}</p>
                  <p className="mt-0.5 text-[15px] font-extrabold text-primary tabular-nums">{r.score}/10</p>
                  <p className="text-[10px] text-muted-foreground">{t(r.recommendation)}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
      <DemoNote text={{ en: "DOIs use the reserved demo prefix 10.55555 — no live resolution in this prototype.", ar: "تستخدم معرفات DOI بادئة تجريبية محفوظة 10.55555 — دون ربط فعلي في هذا النموذج." }} />
    </div>
  );
}
