"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ClipboardList, Plus, Trash2, ArrowUp, ArrowDown, Copy, Eye, Save, CheckCircle2, Lock, Unlock, Clock, CalendarClock,
  ChevronLeft, Download, BarChart3, Pencil, Loader2, Send, Inbox, X, Users,
} from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common, fmtDate, fmtNum, L, type LText } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { surveyWindow, type Audience } from "@/lib/eligibility";
import {
  CHOICE_TYPES, LIKERT_LABELS, QUESTION_TYPES, QUESTION_TYPE_LABELS, scaleOf, validateAnswers, validateQuestions,
  type AnswerValue, type Answers, type MySurveyStatus, type QuestionResult, type QuestionType, type SurveyQuestion, type SurveyResults,
} from "@/lib/surveys";
import {
  listMySurveys, getMySurvey, saveMyResponse, getSurveyResults, exportSurveyResults, type MySurvey, type MySurveyDetail,
} from "@/server/actions/surveys";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { SectionCard, SelectFilter, EmptyState } from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { SectionsManager } from "@/components/platform/sections-manager";
import { AudienceEditor, useAudienceText } from "@/components/platform/audience-editor";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/* ============================================================================
 * Surveys (V3.2 corrections)
 *  - My Surveys (respondents): assigned surveys, status, answering, confirmation.
 *  - Survey Center, Sections, Builder & Distribution, Results & Analytics:
 *    authorised roles only (surveys:view / create / edit). Tabs are filtered by
 *    the same permission rules the server route guard applies.
 * Questions are structured, bilingual data (src/lib/surveys.ts).
 * ==========================================================================*/

const TABS = [
  { value: "my", label: { en: "My Surveys", ar: "استبياناتي" } },
  { value: "library", label: { en: "Survey Center", ar: "مركز الاستبيانات" } },
  { value: "sections", label: { en: "Sections", ar: "الأقسام" } },
  { value: "builder", label: { en: "Builder & Distribution", ar: "المنشئ والتوزيع" } },
  { value: "analytics", label: { en: "Results & Analytics", ar: "النتائج والتحليلات" } },
];

type Survey = {
  id: string; code?: string; title: LText; description?: LText; category?: string; status: string; questions: SurveyQuestion[];
  audience?: Audience; opensAt?: string | null; closesAt?: string | null; estimatedMinutes?: number | null;
  anonymous?: boolean; allowMultiple?: boolean; illustrative?: boolean; archived?: boolean; updatedAt?: string;
};

const MY_STATUS: Record<MySurveyStatus, { label: LText; cls: string }> = {
  not_started: { label: L("Not started", "لم يبدأ"), cls: "bg-primary/10 text-primary" },
  in_progress: { label: L("In progress", "قيد الإجابة"), cls: "bg-warning/15 text-warning" },
  submitted: { label: L("Submitted", "تم الإرسال"), cls: "bg-success/15 text-success" },
  closed: { label: L("Closed", "مغلق"), cls: "bg-muted text-muted-foreground" },
  upcoming: { label: L("Opens soon", "يُفتح قريباً"), cls: "bg-muted text-muted-foreground" },
};
const SURVEY_STATUS: Record<string, LText> = {
  draft: L("Draft", "مسودة"), published: L("Published", "منشور"), closed: L("Closed", "مغلق"), archived: L("Archived", "مؤرشف"),
};
const ANSWER_ERRORS: Record<string, LText> = {
  required: L("This question is required.", "هذا السؤال مطلوب."),
  invalid_option: L("Choose one of the options.", "اختر أحد الخيارات."),
  out_of_range: L("The value is outside the allowed range.", "القيمة خارج النطاق المسموح."),
  invalid_date: L("Enter a valid date.", "أدخل تاريخاً صحيحاً."),
  invalid_text: L("The answer is too long.", "الإجابة طويلة جداً."),
  invalid_value: L("Choose yes or no.", "اختر نعم أو لا."),
  unknown_question: L("Unknown question.", "سؤال غير معروف."),
};
const SERVER_ERRORS: Record<string, LText> = {
  already_submitted: L("You have already submitted this survey.", "لقد أرسلت هذا الاستبيان من قبل."),
  survey_not_open: L("This survey is not open for answers.", "هذا الاستبيان غير متاح للإجابة."),
  survey_not_assigned: L("This survey is not assigned to you.", "هذا الاستبيان غير موجّه إليك."),
  answers_invalid: L("Some answers need your attention.", "بعض الإجابات تحتاج إلى مراجعة."),
};

function useSectionName() {
  const { items } = useCollection("survey_sections");
  const { t } = useLang();
  return (category?: string | null) => {
    const sec = items.find((s: any) => String(s.id) === String(category));
    return sec ? t(sec.name) : category ? String(category) : "";
  };
}

export function SurveysPortal({ page, params }: PortalProps) {
  const role = useRole();
  const manager = canAct(role ?? undefined, "view", "surveys");
  const fallback = manager ? "library" : "my";
  const active = TABS.some((x) => x.value === page) ? page : fallback;
  return (
    <div className="space-y-6" data-portal="surveys">
      <PageHeader
        eyebrow={{ en: "Surveys", ar: "الاستبيانات" }}
        title={active === "my" ? { en: "My Surveys", ar: "استبياناتي" } : { en: "Surveys", ar: "الاستبيانات" }}
        description={active === "my"
          ? { en: "Surveys assigned to you by the faculty. Your answers are saved as you go and submitted once.", ar: "الاستبيانات الموجّهة إليك من الكلية. تُحفظ إجاباتك أثناء التعبئة وتُرسل مرة واحدة." }
          : { en: "Build surveys, choose who receives them, and follow results.", ar: "إنشاء الاستبيانات وتحديد المستهدفين بها ومتابعة النتائج." }}
      />
      <PortalTabs portal="surveys" tabs={TABS} />
      <div className="pt-1">
        {active === "my" && (params.survey ? <TakeSurvey id={params.survey} /> : <MySurveysPage />)}
        {active === "library" && <CenterPage />}
        {active === "sections" && (
          <SectionsManager sectionsKey="survey_sections" itemsKey="surveys" itemsJoinField="category" itemLabel={L("surveys", "استبياناً")} sectionsLabel={L("Survey Sections", "أقسام الاستبيانات")} />
        )}
        {active === "builder" && <BuilderPage initialId={params.id} />}
        {active === "analytics" && <AnalyticsPage initialId={params.id} />}
      </div>
    </div>
  );
}

/* ================= Respondent: My Surveys ================= */

function MySurveysPage() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const sectionName = useSectionName();
  const [items, setItems] = useState<MySurvey[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void listMySurveys().then((r) => { if (!live) return; if (r.ok) setItems(r.data); else setError(r.error); });
    return () => { live = false; };
  }, []);

  if (error) return <EmptyState icon={Inbox} title={L("Your surveys could not be loaded.", "تعذّر تحميل استبياناتك.")} sub={L(error, error)} />;
  if (!items) return <div className="flex items-center gap-2 py-10 text-[13px] text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t(L("Loading…", "جارٍ التحميل…"))}</div>;
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-border bg-card" data-testid="my-surveys-empty">
        <EmptyState icon={ClipboardList} title={L("No surveys are currently assigned to you.", "لا توجد استبيانات موجّهة إليك حالياً.")} />
      </div>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2" data-testid="my-surveys">
      {items.map((s) => {
        const st = MY_STATUS[s.status];
        const canAnswer = s.status === "not_started" || s.status === "in_progress";
        return (
          <li key={s.id} className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm" data-survey={s.id} data-status={s.status}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-muted-foreground">{sectionName(s.category)}</p>
                <h3 className="mt-0.5 text-[15.5px] font-bold leading-snug">{t(s.title as LText)}</h3>
              </div>
              <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold", st.cls)} data-my-status>{t(st.label)}</span>
            </div>
            {s.description && <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{t(s.description as LText)}</p>}
            <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-muted-foreground">
              {s.closesAt && <div className="flex items-center gap-1.5"><CalendarClock className="size-3.5" /><dt className="sr-only">{t(L("Deadline", "آخر موعد"))}</dt><dd>{t(L("Due", "آخر موعد"))} {fmtDate(s.closesAt, lang)}</dd></div>}
              {s.estimatedMinutes && <div className="flex items-center gap-1.5"><Clock className="size-3.5" /><dt className="sr-only">{t(L("Estimated time", "الوقت المتوقع"))}</dt><dd>{t(L(`About ${s.estimatedMinutes} min`, `نحو ${fmtNum(s.estimatedMinutes, lang)} دقائق`))}</dd></div>}
              <div className="flex items-center gap-1.5"><ClipboardList className="size-3.5" /><dd>{fmtNum(s.questions, lang)} {t(L("questions", "أسئلة"))}</dd></div>
              {s.submittedAt && <div className="flex items-center gap-1.5"><CheckCircle2 className="size-3.5 text-success" /><dd>{t(L("Submitted", "أُرسل"))} {fmtDate(s.submittedAt, lang)}</dd></div>}
            </dl>
            <div className="mt-auto pt-4">
              {canAnswer ? (
                <Button className="gap-2" onClick={() => navigate("surveys", "my", { survey: s.id })} data-start-survey>
                  <Send className="size-4" /> {t(s.status === "in_progress" ? L("Continue survey", "متابعة الاستبيان") : L("Complete survey", "إكمال الاستبيان"))}
                </Button>
              ) : (
                <p className="text-[12px] text-muted-foreground">
                  {t(s.status === "submitted" ? L("Thank you — your response has been recorded.", "شكراً لك — سُجّلت إجابتك.")
                    : s.status === "upcoming" ? L("This survey is not open yet.", "لم يُفتح هذا الاستبيان بعد.")
                    : L("This survey is closed.", "هذا الاستبيان مغلق."))}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- One question (respondent view, builder preview) ---------- */

function QuestionInput({ q, value, onChange, error, disabled }: {
  q: SurveyQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue) => void; error?: string; disabled?: boolean;
}) {
  const { t, lang } = useLang();
  const name = `q-${q.id}`;
  const scale = scaleOf(q);
  const body = (() => {
    switch (q.type) {
      case "short_text":
        return <Input id={name} dir="auto" disabled={disabled} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} maxLength={500} />;
      case "long_text":
        return <Textarea id={name} dir="auto" rows={4} disabled={disabled} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} maxLength={5000} />;
      case "number":
        return <Input id={name} type="number" dir="ltr" className="max-w-40" disabled={disabled} min={q.number?.min ?? undefined} max={q.number?.max ?? undefined}
          value={typeof value === "number" ? String(value) : ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />;
      case "date":
        return <Input id={name} type="date" dir="ltr" className="max-w-52" disabled={disabled} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} />;
      case "dropdown":
        return (
          <select id={name} disabled={disabled} className="h-10 w-full max-w-md rounded-md border border-input bg-background px-3 text-[13.5px]" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value || null)}>
            <option value="">{t(L("Choose…", "اختر…"))}</option>
            {(q.options ?? []).map((o) => <option key={o.id} value={o.id}>{t(o.label)}</option>)}
          </select>
        );
      case "single_choice":
        return (
          <div className="space-y-1.5" role="radiogroup" aria-labelledby={`${name}-label`}>
            {(q.options ?? []).map((o) => (
              <label key={o.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-[13.5px] hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/[0.05]">
                <input type="radio" name={name} disabled={disabled} checked={value === o.id} onChange={() => onChange(o.id)} /> {t(o.label)}
              </label>
            ))}
          </div>
        );
      case "multi_choice": {
        const arr = Array.isArray(value) ? value : [];
        return (
          <div className="space-y-1.5" role="group" aria-labelledby={`${name}-label`}>
            {(q.options ?? []).map((o) => (
              <label key={o.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-[13.5px] hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/[0.05]">
                <input type="checkbox" disabled={disabled} checked={arr.includes(o.id)} onChange={() => onChange(arr.includes(o.id) ? arr.filter((x) => x !== o.id) : [...arr, o.id])} /> {t(o.label)}
              </label>
            ))}
          </div>
        );
      }
      case "yes_no":
        return (
          <div className="flex gap-2" role="radiogroup" aria-labelledby={`${name}-label`}>
            {[{ v: true, l: L("Yes", "نعم") }, { v: false, l: L("No", "لا") }].map((o) => (
              <label key={String(o.v)} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-2 text-[13.5px] has-[:checked]:border-primary has-[:checked]:bg-primary/[0.05]">
                <input type="radio" name={name} disabled={disabled} checked={value === o.v} onChange={() => onChange(o.v)} /> {t(o.l)}
              </label>
            ))}
          </div>
        );
      case "rating":
      case "likert": {
        const points = Array.from({ length: scale.max - scale.min + 1 }, (_, i) => scale.min + i);
        return (
          <div>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby={`${name}-label`}>
              {points.map((n) => (
                <label key={n} className={cn("flex min-w-11 cursor-pointer flex-col items-center rounded-lg border px-2.5 py-2 text-[13px] font-bold transition-colors",
                  value === n ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/40")}>
                  <input type="radio" className="sr-only" name={name} disabled={disabled} checked={value === n} onChange={() => onChange(n)} />
                  {fmtNum(n, lang)}
                  {q.type === "likert" && <span className="mt-0.5 max-w-24 text-center text-[10px] font-medium leading-tight">{t(LIKERT_LABELS[n - 1])}</span>}
                </label>
              ))}
            </div>
            {q.type === "rating" && (q.scale?.minLabel || q.scale?.maxLabel) && (
              <div className="mt-1 flex max-w-md justify-between text-[11px] text-muted-foreground">
                <span>{q.scale?.minLabel ? t(q.scale.minLabel) : ""}</span><span>{q.scale?.maxLabel ? t(q.scale.maxLabel) : ""}</span>
              </div>
            )}
          </div>
        );
      }
    }
  })();
  return (
    <fieldset className={cn("rounded-xl border bg-card p-4", error ? "border-danger/60" : "border-border")} data-question={q.type} data-qid={q.id}>
      <legend id={`${name}-label`} className="sr-only">{t(q.title)}</legend>
      <label htmlFor={name} className="block text-[14px] font-bold leading-snug" aria-hidden>
        {t(q.title)}{q.required && <span className="ms-1 text-danger" title={t(L("Required", "مطلوب"))}>*</span>}
      </label>
      {q.description && (q.description.en || q.description.ar) && <p className="mt-0.5 text-[12px] text-muted-foreground">{t(q.description)}</p>}
      <div className="mt-3">{body}</div>
      {error && <p className="mt-2 text-[12px] font-semibold text-danger" role="alert">{t(ANSWER_ERRORS[error] ?? L(error, error))}</p>}
    </fieldset>
  );
}

/* ---------- Respondent: answer one survey ---------- */

function TakeSurvey({ id }: { id: string }) {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const { toast } = useToast();
  const [detail, setDetail] = useState<MySurveyDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"save" | "submit" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void getMySurvey(id).then((r) => {
      if (!live) return;
      if (r.ok) { setDetail(r.data); setAnswers(r.data.answers ?? {}); } else setLoadError(r.error);
    });
    return () => { live = false; };
  }, [id]);

  if (loadError) return <EmptyState icon={Inbox} title={SERVER_ERRORS[loadError] ?? L("This survey is not available.", "هذا الاستبيان غير متاح.")} />;
  if (!detail) return <div className="flex items-center gap-2 py-10 text-[13px] text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t(L("Loading…", "جارٍ التحميل…"))}</div>;

  const readOnly = !(detail.status === "not_started" || detail.status === "in_progress") || !!done;
  const back = () => navigate("surveys", "my");

  const save = async (submit: boolean) => {
    const local = validateAnswers(detail.questionList, answers, { submit });
    setErrors(local);
    if (Object.keys(local).length) {
      toast({ title: t(SERVER_ERRORS.answers_invalid), variant: "destructive" });
      document.querySelector(`[data-qid="${Object.keys(local)[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(submit ? "submit" : "save");
    const r = await saveMyResponse(detail.id, answers, submit);
    setBusy(null);
    if (!r.ok) {
      if (r.fields) setErrors(r.fields);
      toast({ title: t(L("Not saved", "لم يُحفظ")), description: t(SERVER_ERRORS[r.error] ?? L(r.error, r.error)), variant: "destructive" });
      return;
    }
    if (submit) setDone(r.data.submittedAt ?? new Date().toISOString());
    else {
      setDetail({ ...detail, status: "in_progress" });
      toast({ title: t(L("Progress saved", "حُفظ التقدّم")), description: t(L("You can come back and finish later.", "يمكنك العودة لاحقاً لإكمال الإجابة.")) });
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-success/40 bg-success/[0.06] p-8 text-center" data-testid="survey-submitted">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h2 className="mt-3 text-xl font-bold">{t(L("Thank you — your response was submitted", "شكراً لك — تم إرسال إجابتك"))}</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{fmtDate(done, lang, "long")}</p>
        <Button variant="outline" className="mt-5 gap-2" onClick={back}><ChevronLeft className="size-4 rtl:rotate-180" />{t(L("Back to My Surveys", "العودة إلى استبياناتي"))}</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="take-survey">
      <button className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline" onClick={back}><ChevronLeft className="size-4 rtl:rotate-180" />{t(L("My Surveys", "استبياناتي"))}</button>
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">{t(detail.title as LText)}</h2>
        {detail.description && <p className="mt-1 text-[13.5px] text-muted-foreground">{t(detail.description as LText)}</p>}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
          {detail.closesAt && <span>{t(L("Due", "آخر موعد"))} {fmtDate(detail.closesAt, lang)}</span>}
          {detail.anonymous && <span>{t(L("Anonymous: results are reported without your name.", "مجهول الهوية: تُعرض النتائج دون اسمك."))}</span>}
          <span><span className="text-danger">*</span> {t(L("required", "مطلوب"))}</span>
        </p>
      </div>
      {detail.questionList.map((q) => (
        <QuestionInput key={q.id} q={q} value={answers[q.id]} error={errors[q.id]} disabled={readOnly}
          onChange={(v) => { setAnswers((a) => ({ ...a, [q.id]: v })); setErrors((e) => { const n = { ...e }; delete n[q.id]; return n; }); }} />
      ))}
      {!readOnly && (
        <div className="sticky bottom-3 flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
          <Button variant="outline" className="gap-2" disabled={!!busy} onClick={() => void save(false)} data-testid="survey-save">
            {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}{t(L("Save progress", "حفظ التقدّم"))}
          </Button>
          <Button className="gap-2" disabled={!!busy} onClick={() => {
            const local = validateAnswers(detail.questionList, answers, { submit: true });
            setErrors(local);
            if (Object.keys(local).length) { void save(true); return; }
            setConfirm(true);
          }} data-testid="survey-submit">
            {busy === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t(L("Submit", "إرسال"))}
          </Button>
        </div>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t(L("Submit your answers?", "إرسال إجاباتك؟"))}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(detail.allowMultiple ? L("You can respond again later.", "يمكنك الإجابة مرة أخرى لاحقاً.") : L("After submitting you cannot change your answers.", "بعد الإرسال لا يمكنك تعديل إجاباتك."))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(L("Cancel", "إلغاء"))}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void save(true)} data-testid="survey-confirm">{t(L("Submit", "إرسال"))}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ================= Management: Survey Center ================= */

function CenterPage() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const role = useRole();
  const canEdit = canAct(role ?? undefined, "edit", "surveys") || canAct(role ?? undefined, "create", "surveys");
  const { items: surveys } = useCollection<Survey>("surveys");
  const sectionName = useSectionName();
  const audienceText = useAudienceText();
  const [status, setStatus] = useState("__all__");
  const rows = surveys.filter((s) => status === "__all__" || s.status === status);
  const count = (st: string) => surveys.filter((s) => s.status === st).length;

  const columns: Column<Survey>[] = [
    {
      key: "title", header: { en: "Survey", ar: "الاستبيان" }, sortValue: (s) => s.title.en,
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold">{t(s.title)}</p>
          <p className="text-[11px] text-muted-foreground">{sectionName(s.category)} · {fmtNum(s.questions?.length ?? 0, lang)} {t(L("questions", "أسئلة"))}{s.illustrative ? ` · ${t(L("Illustrative example", "مثال توضيحي"))}` : ""}</p>
        </div>
      ),
    },
    { key: "aud", header: { en: "Audience", ar: "الجمهور" }, render: (s) => <span className="text-[12px] text-muted-foreground">{audienceText(s.audience)}</span> },
    {
      key: "window", header: { en: "Open period", ar: "فترة الإتاحة" },
      render: (s) => <span className="text-[12px] text-muted-foreground">{s.opensAt || s.closesAt ? `${s.opensAt ? fmtDate(s.opensAt, lang) : "…"} – ${s.closesAt ? fmtDate(s.closesAt, lang) : "…"}` : t(L("Not scheduled", "غير مجدول"))}</span>,
    },
    { key: "status", header: common.status, render: (s) => <Badge variant={s.status === "published" ? "default" : "outline"}>{t(SURVEY_STATUS[s.status] ?? L(s.status, s.status))}{s.status === "published" && surveyWindow(s as unknown as Record<string, unknown>) === "closed" ? ` · ${t(L("ended", "انتهى"))}` : ""}</Badge> },
    {
      key: "act", header: { en: "Actions", ar: "الإجراءات" }, headerClassName: "sr-only", className: "text-end whitespace-nowrap",
      render: (s) => (
        <div className="flex justify-end gap-1">
          {canEdit && <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate("surveys", "builder", { id: s.id })} data-edit-survey={s.id}><Pencil className="size-3.5" />{t(L("Edit", "تعديل"))}</Button>}
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => navigate("surveys", "analytics", { id: s.id })}><BarChart3 className="size-3.5" />{t(L("Results", "النتائج"))}</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4" data-testid="survey-center">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["published", L("Published", "منشورة")], ["draft", L("Drafts", "مسودات")], ["closed", L("Closed", "مغلقة")], ["__all__", L("All surveys", "كل الاستبيانات")]].map(([k, l]) => (
          <div key={k as string} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className="text-2xl font-extrabold tabular-nums text-primary">{fmtNum(k === "__all__" ? surveys.length : count(k as string), lang)}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(l as LText)}</p>
          </div>
        ))}
      </div>
      <DataTable
        columns={columns} rows={rows} pageSize={8}
        searchValue={(s) => `${s.code ?? ""} ${s.title.en} ${s.title.ar}`}
        searchPlaceholder={{ en: "Search surveys…", ar: "ابحث في الاستبيانات…" }}
        emptyTitle={{ en: "No surveys yet.", ar: "لا توجد استبيانات بعد." }}
        toolbarExtra={
          <div className="flex gap-2">
            <SelectFilter value={status} onChange={setStatus} allLabel={common.allStatuses} options={Object.entries(SURVEY_STATUS).map(([value, label]) => ({ value, label }))} />
            {canEdit && <Button size="sm" className="gap-1.5" onClick={() => navigate("surveys", "builder", { id: "new" })} data-testid="new-survey"><Plus className="size-4" />{t(L("New survey", "استبيان جديد"))}</Button>}
          </div>
        }
      />
    </div>
  );
}

/* ================= Management: Builder & Distribution ================= */

type Draft = {
  title: LText; description: LText; category: string; estimatedMinutes: number | null; anonymous: boolean; allowMultiple: boolean;
  questions: SurveyQuestion[]; audience: Audience; opensAt: string; closesAt: string;
};
const blankDraft = (category: string): Draft => ({
  title: { en: "", ar: "" }, description: { en: "", ar: "" }, category, estimatedMinutes: 5, anonymous: true, allowMultiple: false,
  questions: [], audience: { roles: ["student"] }, opensAt: "", closesAt: "",
});
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function newQuestion(type: QuestionType): SurveyQuestion {
  const id = uid("q");
  const q: SurveyQuestion = { id, type, title: { en: "", ar: "" }, required: false };
  if (CHOICE_TYPES.includes(type)) q.options = [{ id: uid("o"), label: { en: "", ar: "" } }, { id: uid("o"), label: { en: "", ar: "" } }];
  if (type === "rating") q.scale = { min: 1, max: 5, minLabel: { en: "", ar: "" }, maxLabel: { en: "", ar: "" } };
  if (type === "number") q.number = { min: null, max: null };
  return q;
}

/** Keep only the settings that belong to the question's type. */
function normalizeQuestion(q: SurveyQuestion): SurveyQuestion {
  const out: SurveyQuestion = { id: q.id, type: q.type, title: q.title, required: !!q.required };
  if (q.description && (q.description.en || q.description.ar)) out.description = q.description;
  if (CHOICE_TYPES.includes(q.type)) out.options = q.options ?? [];
  if (q.type === "rating") out.scale = q.scale ?? { min: 1, max: 5 };
  if (q.type === "number") out.number = q.number ?? {};
  return out;
}

function Bi({ value, onChange, en, ar, multiline, test }: { value: LText; onChange: (v: LText) => void; en: LText; ar: LText; multiline?: boolean; test?: string }) {
  const { t } = useLang();
  const C = multiline ? Textarea : Input;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1"><Label className="text-[11.5px]">{t(en)}</Label>
        <C dir="ltr" lang="en" value={value.en} data-bi={test ? `${test}-en` : undefined} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, en: e.target.value })} {...(multiline ? { rows: 2 } : {})} /></div>
      <div className="space-y-1"><Label className="text-[11.5px]">{t(ar)}</Label>
        <C dir="rtl" lang="ar" value={value.ar} data-bi={test ? `${test}-ar` : undefined} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, ar: e.target.value })} {...(multiline ? { rows: 2 } : {})} /></div>
    </div>
  );
}

function BuilderPage({ initialId }: { initialId?: string }) {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const { toast } = useToast();
  const { items: surveys, create, update } = useCollection<Survey>("surveys");
  const { items: sections } = useCollection<{ id: string; name: LText }>("survey_sections");
  const [editId, setEditId] = useState<string | null>(initialId && initialId !== "new" ? initialId : null);
  const [draft, setDraft] = useState<Draft>(() => blankDraft("other"));
  const [preview, setPreview] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const [previewAnswers, setPreviewAnswers] = useState<Answers>({});
  const loadedFor = useRef<string | null>(null);
  const editing = editId ? surveys.find((s) => s.id === editId) ?? null : null;

  // Load the stored survey once it is available (structured data → editor state).
  useEffect(() => {
    if (!editing || loadedFor.current === editing.id) return;
    loadedFor.current = editing.id;
    setDraft({
      title: editing.title, description: editing.description ?? { en: "", ar: "" }, category: editing.category ?? "other",
      estimatedMinutes: editing.estimatedMinutes ?? null, anonymous: editing.anonymous !== false, allowMultiple: !!editing.allowMultiple,
      questions: (editing.questions ?? []).map((q) => ({ ...q })), audience: editing.audience ?? {},
      opensAt: (editing.opensAt ?? "").slice(0, 10), closesAt: (editing.closesAt ?? "").slice(0, 10),
    });
    setIssues([]);
  }, [editing]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setQ = (id: string, patch: Partial<SurveyQuestion>) => set({ questions: draft.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) });
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= draft.questions.length) return;
    const next = [...draft.questions];
    [next[i], next[j]] = [next[j], next[i]];
    set({ questions: next });
  };
  const duplicate = (i: number) => {
    const src = draft.questions[i];
    const copy: SurveyQuestion = JSON.parse(JSON.stringify(src));
    copy.id = uid("q");
    copy.options = copy.options?.map((o) => ({ ...o, id: uid("o") }));
    const next = [...draft.questions];
    next.splice(i + 1, 0, copy);
    set({ questions: next });
  };

  const persist = (status: "draft" | "published" | "closed") => {
    const questions = draft.questions.map(normalizeQuestion);
    const problems = [
      ...(!draft.title.en.trim() ? ["Enter the survey title in English."] : []),
      ...(status === "published" && !draft.title.ar.trim() ? ["Enter the survey title in Arabic."] : []),
      ...validateQuestions(questions, { forPublish: status === "published" }),
      ...(draft.opensAt && draft.closesAt && draft.closesAt < draft.opensAt ? ["The closing date is before the opening date."] : []),
    ];
    setIssues(problems);
    if (problems.length) return;
    const values = {
      title: draft.title, description: draft.description, category: draft.category, estimatedMinutes: draft.estimatedMinutes,
      anonymous: draft.anonymous, allowMultiple: draft.allowMultiple, questions, audience: draft.audience,
      opensAt: draft.opensAt ? `${draft.opensAt}T00:00:00.000Z` : null, closesAt: draft.closesAt ? `${draft.closesAt}T23:59:59.000Z` : null, status,
    };
    const summary = L(`Survey “${draft.title.en}” saved (${status})`, `حفظ الاستبيان «${draft.title.ar || draft.title.en}» (${status})`);
    const res = editing ? update("surveys", editing.id, values, summary, status === "published" ? "publish" : "edit") : create("surveys", values, summary);
    if (!res.ok) { toast({ title: t(L("Not saved", "لم يُحفظ")), description: t(res.error!), variant: "destructive" }); return; }
    if (!editing && res.id) { loadedFor.current = res.id; setEditId(res.id); }
    toast({
      title: t(status === "published" ? L("Survey published", "نُشر الاستبيان") : status === "closed" ? L("Survey closed", "أُغلق الاستبيان") : L("Draft saved", "حُفظت المسودة")),
      description: t(status === "published" ? L("It now appears in My Surveys for the selected audience.", "يظهر الآن في «استبياناتي» للجمهور المحدد.") : L("Saved.", "تم الحفظ.")),
    });
  };

  const current = editing?.status ?? "draft";

  return (
    <div className="space-y-5" data-testid="survey-builder">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <SelectFilter value={editId ?? ""} onChange={(v) => { loadedFor.current = null; setEditId(v); navigate("surveys", "builder", { id: v }); }}
            options={surveys.map((s) => ({ value: s.id, label: s.title }))} className="w-[280px]" />
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { loadedFor.current = null; setEditId(null); setDraft(blankDraft(sections[0]?.id ?? "other")); setIssues([]); navigate("surveys", "builder", { id: "new" }); }}>
            <Plus className="size-3.5" />{t(L("New survey", "استبيان جديد"))}
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" data-builder-status>{t(editing ? SURVEY_STATUS[current] ?? L(current, current) : L("New — not saved", "جديد — غير محفوظ"))}</Badge>
          <Button variant={preview ? "default" : "outline"} size="sm" className="gap-1.5" onClick={() => setPreview((v) => !v)} data-testid="survey-preview-toggle">
            <Eye className="size-4" />{t(preview ? L("Back to editing", "العودة للتحرير") : L("Student preview", "معاينة الطالب"))}
          </Button>
        </div>
      </div>

      {preview ? (
        <div className="mx-auto max-w-3xl space-y-4" data-testid="survey-preview">
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/[0.03] p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary">{t(L("Preview — answers are not saved", "معاينة — لا تُحفظ الإجابات"))}</p>
            <h2 className="mt-1 text-xl font-bold">{t(draft.title)}</h2>
            {(draft.description.en || draft.description.ar) && <p className="mt-1 text-[13.5px] text-muted-foreground">{t(draft.description)}</p>}
          </div>
          {draft.questions.map((q) => (
            <QuestionInput key={q.id} q={normalizeQuestion(q)} value={previewAnswers[q.id]} onChange={(v) => setPreviewAnswers((a) => ({ ...a, [q.id]: v }))} />
          ))}
          {!draft.questions.length && <EmptyState icon={ClipboardList} title={L("Add questions to preview them.", "أضف أسئلة لمعاينتها.")} />}
        </div>
      ) : (
        <>
          <SectionCard title={{ en: "Survey details", ar: "بيانات الاستبيان" }}>
            <div className="space-y-3">
              <Bi value={draft.title} onChange={(title) => set({ title })} en={L("Title (English)", "العنوان (بالإنجليزية)")} ar={L("Title (Arabic)", "العنوان (بالعربية)")} test="survey-title" />
              <Bi value={draft.description} onChange={(description) => set({ description })} en={L("Description (English)", "الوصف (بالإنجليزية)")} ar={L("Description (Arabic)", "الوصف (بالعربية)")} multiline />
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1"><Label className="text-[11.5px]">{t(common.category)}</Label>
                  <SelectFilter value={draft.category} onChange={(category) => set({ category })} options={sections.map((s) => ({ value: String(s.id), label: s.name }))} className="w-full" /></div>
                <div className="space-y-1"><Label className="text-[11.5px]">{t(L("Estimated minutes", "الدقائق المتوقعة"))}</Label>
                  <Input type="number" dir="ltr" min={1} max={240} value={draft.estimatedMinutes ?? ""} onChange={(e) => set({ estimatedMinutes: e.target.value ? Number(e.target.value) : null })} /></div>
                <label className="flex items-center gap-2 pt-6 text-[12.5px] font-semibold"><input type="checkbox" checked={draft.anonymous} onChange={() => set({ anonymous: !draft.anonymous })} />{t(L("Anonymous results", "نتائج مجهولة الهوية"))}</label>
                <label className="flex items-center gap-2 pt-6 text-[12.5px] font-semibold"><input type="checkbox" checked={draft.allowMultiple} onChange={() => set({ allowMultiple: !draft.allowMultiple })} />{t(L("Allow more than one response", "السماح بأكثر من إجابة"))}</label>
              </div>
            </div>
          </SectionCard>

          <SectionCard title={{ en: "Questions", ar: "الأسئلة" }} description={{ en: "Add, edit, duplicate and reorder questions. Each question is stored with its type, bilingual text and settings.", ar: "أضف الأسئلة وعدّلها وكرّرها ورتّبها. يُحفظ كل سؤال بنوعه ونصه ثنائي اللغة وإعداداته." }}>
            <div className="grid gap-5 lg:grid-cols-[200px_1fr]">
              <div>
                <p className="mb-2 text-xs font-bold text-muted-foreground">{t(L("Add a question", "إضافة سؤال"))}</p>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
                  {QUESTION_TYPES.map((qt) => (
                    <button key={qt} data-add-question={qt} onClick={() => set({ questions: [...draft.questions, newQuestion(qt)] })}
                      className="flex items-center justify-between rounded-lg border border-dashed border-border bg-background px-3 py-2 text-[12.5px] font-semibold hover:border-primary/50 hover:bg-accent/40">
                      {t(QUESTION_TYPE_LABELS[qt])}<Plus className="size-3.5 text-primary" />
                    </button>
                  ))}
                </div>
              </div>
              <ol className="space-y-3" data-testid="question-list">
                {draft.questions.length === 0 && <li className="rounded-xl border border-border"><EmptyState icon={ClipboardList} title={L("No questions yet.", "لا توجد أسئلة بعد.")} /></li>}
                {draft.questions.map((q, i) => (
                  <li key={q.id} className="rounded-xl border border-border bg-card p-4" data-builder-question={q.type}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-extrabold text-primary">{fmtNum(i + 1, lang)}</span>
                        <select aria-label={t(L(`Type of question ${i + 1}`, `نوع السؤال ${i + 1}`))} className="h-8 rounded-md border border-input bg-background px-2 text-[12.5px]" value={q.type}
                          onChange={(e) => { const nt = e.target.value as QuestionType; const fresh = newQuestion(nt); setQ(q.id, { type: nt, options: q.options?.length && CHOICE_TYPES.includes(nt) ? q.options : fresh.options, scale: fresh.scale, number: fresh.number }); }}>
                          {QUESTION_TYPES.map((qt) => <option key={qt} value={qt}>{t(QUESTION_TYPE_LABELS[qt])}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center gap-1">
                        <label className="me-2 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold"><input type="checkbox" checked={q.required} onChange={() => setQ(q.id, { required: !q.required })} data-required />{t(L("Required", "مطلوب"))}</label>
                        <button className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-primary disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t(L(`Move question ${i + 1} up`, `تحريك السؤال ${i + 1} لأعلى`))} data-move-up><ArrowUp className="size-3.5" /></button>
                        <button className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-primary disabled:opacity-30" disabled={i === draft.questions.length - 1} onClick={() => move(i, 1)} aria-label={t(L(`Move question ${i + 1} down`, `تحريك السؤال ${i + 1} لأسفل`))} data-move-down><ArrowDown className="size-3.5" /></button>
                        <button className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-primary" onClick={() => duplicate(i)} aria-label={t(L(`Duplicate question ${i + 1}`, `تكرار السؤال ${i + 1}`))} data-duplicate><Copy className="size-3.5" /></button>
                        <button className="rounded p-1.5 text-muted-foreground hover:bg-danger/10 hover:text-danger" onClick={() => set({ questions: draft.questions.filter((x) => x.id !== q.id) })} aria-label={t(L(`Delete question ${i + 1}`, `حذف السؤال ${i + 1}`))} data-delete><Trash2 className="size-3.5" /></button>
                      </div>
                    </div>
                    <Bi value={q.title} onChange={(title) => setQ(q.id, { title })} en={L("Question (English)", "السؤال (بالإنجليزية)")} ar={L("Question (Arabic)", "السؤال (بالعربية)")} test={`q${i}`} />
                    {CHOICE_TYPES.includes(q.type) && (
                      <div className="mt-3 space-y-2" data-options>
                        <p className="text-[11.5px] font-bold text-muted-foreground">{t(L("Options", "الخيارات"))}</p>
                        {(q.options ?? []).map((o, oi) => (
                          <div key={o.id} className="flex items-center gap-2">
                            <Input dir="ltr" lang="en" value={o.label.en} data-opt={`${i}-${oi}-en`} placeholder={t(L(`Option ${oi + 1} (English)`, `الخيار ${oi + 1} (بالإنجليزية)`))} onChange={(e) => setQ(q.id, { options: (q.options ?? []).map((x) => (x.id === o.id ? { ...x, label: { ...x.label, en: e.target.value } } : x)) })} />
                            <Input dir="rtl" lang="ar" value={o.label.ar} data-opt={`${i}-${oi}-ar`} placeholder={t(L(`Option ${oi + 1} (Arabic)`, `الخيار ${oi + 1} (بالعربية)`))} onChange={(e) => setQ(q.id, { options: (q.options ?? []).map((x) => (x.id === o.id ? { ...x, label: { ...x.label, ar: e.target.value } } : x)) })} />
                            <button className="rounded p-1 text-muted-foreground hover:text-danger disabled:opacity-30" disabled={(q.options ?? []).length <= 2} aria-label={t(L(`Remove option ${oi + 1}`, `حذف الخيار ${oi + 1}`))} onClick={() => setQ(q.id, { options: (q.options ?? []).filter((x) => x.id !== o.id) })}><X className="size-3.5" /></button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => setQ(q.id, { options: [...(q.options ?? []), { id: uid("o"), label: { en: "", ar: "" } }] })} data-add-option><Plus className="size-3.5" />{t(L("Add option", "إضافة خيار"))}</Button>
                      </div>
                    )}
                    {q.type === "rating" && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2" data-rating-config>
                        <div className="flex items-end gap-2">
                          <div className="space-y-1"><Label className="text-[11.5px]">{t(L("Lowest", "الأدنى"))}</Label><Input type="number" dir="ltr" className="w-20" min={0} max={9} value={q.scale?.min ?? 1} onChange={(e) => setQ(q.id, { scale: { ...(q.scale ?? { min: 1, max: 5 }), min: Number(e.target.value) } })} data-scale-min /></div>
                          <div className="space-y-1"><Label className="text-[11.5px]">{t(L("Highest", "الأعلى"))}</Label><Input type="number" dir="ltr" className="w-20" min={1} max={10} value={q.scale?.max ?? 5} onChange={(e) => setQ(q.id, { scale: { ...(q.scale ?? { min: 1, max: 5 }), max: Number(e.target.value) } })} data-scale-max /></div>
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Bi value={q.scale?.minLabel ?? { en: "", ar: "" }} onChange={(minLabel) => setQ(q.id, { scale: { ...(q.scale ?? { min: 1, max: 5 }), minLabel } })}
                            en={L("Label of the lowest point (English)", "وصف الدرجة الدنيا (بالإنجليزية)")} ar={L("Label of the lowest point (Arabic)", "وصف الدرجة الدنيا (بالعربية)")} />
                          <Bi value={q.scale?.maxLabel ?? { en: "", ar: "" }} onChange={(maxLabel) => setQ(q.id, { scale: { ...(q.scale ?? { min: 1, max: 5 }), maxLabel } })}
                            en={L("Label of the highest point (English)", "وصف الدرجة العليا (بالإنجليزية)")} ar={L("Label of the highest point (Arabic)", "وصف الدرجة العليا (بالعربية)")} />
                        </div>
                      </div>
                    )}
                    {q.type === "number" && (
                      <div className="mt-3 flex gap-2">
                        <div className="space-y-1"><Label className="text-[11.5px]">{t(L("Minimum", "الحد الأدنى"))}</Label><Input type="number" dir="ltr" className="w-28" value={q.number?.min ?? ""} onChange={(e) => setQ(q.id, { number: { ...q.number, min: e.target.value === "" ? null : Number(e.target.value) } })} /></div>
                        <div className="space-y-1"><Label className="text-[11.5px]">{t(L("Maximum", "الحد الأعلى"))}</Label><Input type="number" dir="ltr" className="w-28" value={q.number?.max ?? ""} onChange={(e) => setQ(q.id, { number: { ...q.number, max: e.target.value === "" ? null : Number(e.target.value) } })} /></div>
                      </div>
                    )}
                    {q.type === "likert" && <p className="mt-2 text-[11.5px] text-muted-foreground">{t(L("Five points from “Strongly disagree” to “Strongly agree”.", "خمس درجات من «غير موافق بشدة» إلى «موافق بشدة»."))}</p>}
                  </li>
                ))}
              </ol>
            </div>
          </SectionCard>

          <SectionCard title={{ en: "Distribution", ar: "التوزيع" }} description={{ en: "Who receives the survey and when it is open. Enforced on the server and in the database.", ar: "من يستلم الاستبيان ومتى يكون متاحاً. تُطبَّق القواعد على الخادم وفي قاعدة البيانات." }}>
            <AudienceEditor
              value={draft.audience} onChange={(audience) => set({ audience })}
              window={{ from: draft.opensAt, until: draft.closesAt }} onWindowChange={(w) => set({ opensAt: w.from, closesAt: w.until })}
              windowLabels={{ from: L("Opens on", "يُفتح في"), until: L("Closes on", "يُغلق في") }}
            />
          </SectionCard>
        </>
      )}

      {issues.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-[12.5px] text-danger" role="alert" data-testid="survey-issues">
          {issues.map((m, i) => <li key={i} dir="ltr">• {m}</li>)}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-card p-3">
        <Button variant="outline" className="gap-1.5" onClick={() => persist("draft")} data-testid="survey-save-draft"><Save className="size-4" />{t(L("Save draft", "حفظ كمسودة"))}</Button>
        {current === "published" ? (
          <Button variant="outline" className="gap-1.5" onClick={() => persist("closed")} data-testid="survey-close"><Lock className="size-4" />{t(L("Close survey", "إغلاق الاستبيان"))}</Button>
        ) : null}
        <Button className="gap-1.5" onClick={() => persist("published")} data-testid="survey-publish">
          {current === "closed" ? <Unlock className="size-4" /> : <CheckCircle2 className="size-4" />}
          {t(current === "published" ? L("Update published survey", "تحديث الاستبيان المنشور") : current === "closed" ? L("Reopen", "إعادة الفتح") : L("Publish", "نشر"))}
        </Button>
      </div>
    </div>
  );
}

/* ================= Management: Results & Analytics ================= */

function Bar({ label, count, total, testId }: { label: string; count: number; total: number; testId?: string }) {
  const { lang } = useLang();
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_1fr_4.5rem] items-center gap-3 text-[12.5px]" data-bar={testId}>
      <span className="truncate" title={label}>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
      <span className="text-end tabular-nums text-muted-foreground">{fmtNum(count, lang)} · {fmtNum(pct, lang)}%</span>
    </div>
  );
}

function ResultCard({ r }: { r: QuestionResult }) {
  const { t, lang } = useLang();
  return (
    <div className="rounded-xl border border-border bg-card p-4" data-result={r.kind}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="text-[13.5px] font-bold leading-snug">{t(r.title)}</p>
        <Badge variant="outline" className="shrink-0">{t(QUESTION_TYPE_LABELS[r.type])}</Badge>
      </div>
      <p className="mb-2 text-[11.5px] text-muted-foreground">{fmtNum(r.answered, lang)} {t(L("answers", "إجابة"))}</p>
      {r.kind === "choice" && <div className="space-y-1.5">{r.counts.map((c) => <Bar key={c.option.id} label={t(c.option.label)} count={c.count} total={r.answered} testId={c.option.id} />)}</div>}
      {r.kind === "scale" && (
        <div className="space-y-1.5">
          <p className="text-[12.5px]">{t(L("Average", "المتوسط"))}: <b className="tabular-nums" data-mean>{r.mean == null ? "—" : fmtNum(r.mean, lang)}</b> / {fmtNum(r.max, lang)}</p>
          {r.distribution.map((d) => <Bar key={d.value} label={r.type === "likert" ? t(LIKERT_LABELS[d.value - 1]) : fmtNum(d.value, lang)} count={d.count} total={r.answered} />)}
        </div>
      )}
      {r.kind === "yes_no" && <div className="space-y-1.5"><Bar label={t(L("Yes", "نعم"))} count={r.yes} total={r.answered} /><Bar label={t(L("No", "لا"))} count={r.no} total={r.answered} /></div>}
      {r.kind === "number" && (
        <p className="text-[12.5px]">{t(L("Average", "المتوسط"))} <b>{r.mean == null ? "—" : fmtNum(r.mean, lang)}</b> · {t(L("Lowest", "الأدنى"))} <b>{r.min == null ? "—" : fmtNum(r.min, lang)}</b> · {t(L("Highest", "الأعلى"))} <b>{r.max == null ? "—" : fmtNum(r.max, lang)}</b></p>
      )}
      {r.kind === "text" && (
        r.samples.length ? <ul className="max-h-44 space-y-1.5 overflow-y-auto text-[12.5px]">{r.samples.map((s, i) => <li key={i} className="rounded-md bg-muted/50 px-2.5 py-1.5" dir="auto">{s}</li>)}</ul>
          : <p className="text-[12px] text-muted-foreground">{t(L("No written answers.", "لا توجد إجابات نصية."))}</p>
      )}
    </div>
  );
}

function AnalyticsPage({ initialId }: { initialId?: string }) {
  const { t, lang } = useLang();
  const role = useRole();
  const { toast } = useToast();
  const canExport = canAct(role ?? undefined, "export", "surveys");
  const { items: surveys } = useCollection<Survey>("surveys");
  const withAnswers = useMemo(() => surveys.filter((s) => s.status !== "draft"), [surveys]);
  const [id, setId] = useState(initialId ?? "");
  const selected = surveys.find((s) => s.id === (id || withAnswers[0]?.id));
  // Results are kept per survey id, so switching surveys shows "loading" until its own results arrive.
  const [loaded, setLoaded] = useState<{ id: string; data: SurveyResults | null; error: string | null } | null>(null);
  const selectedId = selected?.id ?? null;
  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    void getSurveyResults(selectedId).then((r) => {
      if (live) setLoaded({ id: selectedId, data: r.ok ? r.data : null, error: r.ok ? null : r.error });
    });
    return () => { live = false; };
  }, [selectedId]);
  const current = loaded && loaded.id === selectedId ? loaded : null;
  const data = current?.data ?? null;
  const error = current?.error ?? null;

  const exportCsv = async () => {
    if (!selected) return;
    const r = await exportSurveyResults(selected.id, lang);
    if (!r.ok) { toast({ title: t(L("Export failed", "فشل التصدير")), description: r.error, variant: "destructive" }); return; }
    const url = URL.createObjectURL(new Blob([r.data.csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = r.data.filename; a.click();
    URL.revokeObjectURL(url);
  };

  if (!selected) return <EmptyState icon={BarChart3} title={L("No published surveys yet.", "لا توجد استبيانات منشورة بعد.")} />;
  const rate = data?.assigned ? Math.round((data.submitted / data.assigned) * 100) : null;

  return (
    <div className="space-y-5" data-testid="survey-results">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SelectFilter value={selected.id} onChange={setId} options={withAnswers.map((s) => ({ value: s.id, label: s.title }))} className="w-[320px]" />
        {canExport && <Button variant="outline" size="sm" className="gap-1.5" onClick={() => void exportCsv()} data-testid="survey-export"><Download className="size-4" />{t(L("Export CSV", "تصدير CSV"))}</Button>}
      </div>
      {selected.illustrative && (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-[12.5px]">
          {t(L("Illustrative example: the stored responses of this survey are demonstration data.", "مثال توضيحي: الإجابات المخزنة لهذا الاستبيان بيانات للعرض فقط."))}
        </p>
      )}
      {error && <EmptyState icon={BarChart3} title={L("Results could not be loaded.", "تعذّر تحميل النتائج.")} sub={L(error, error)} />}
      {!data && !error && <div className="flex items-center gap-2 py-8 text-[13px] text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t(L("Loading results…", "جارٍ تحميل النتائج…"))}</div>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="survey-monitoring">
            {[
              { l: L("Submitted responses", "إجابات مُرسلة"), v: fmtNum(data.submitted, lang), k: "submitted" },
              { l: L("In progress", "قيد الإجابة"), v: fmtNum(data.inProgress, lang), k: "progress" },
              { l: L("Assigned people", "المستهدفون"), v: data.assigned == null ? "—" : fmtNum(data.assigned, lang), k: "assigned" },
              { l: L("Response rate", "نسبة الاستجابة"), v: rate == null ? "—" : `${fmtNum(rate, lang)}%`, k: "rate" },
            ].map((x) => (
              <div key={x.k} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm" data-monitor={x.k}>
                <p className="text-2xl font-extrabold tabular-nums text-primary">{x.v}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px] font-semibold text-muted-foreground">{x.k === "assigned" && <Users className="size-3.5" />}{t(x.l)}</p>
              </div>
            ))}
          </div>
          {data.assigned == null && (
            <p className="text-[11.5px] text-muted-foreground">{t(L("The number of assigned people is computed from accounts in live mode only.", "يُحسب عدد المستهدفين من الحسابات في الوضع الفعلي فقط."))}</p>
          )}
          <div className="grid gap-4 lg:grid-cols-2">{data.questions.map((q) => <ResultCard key={q.id} r={q} />)}</div>
          <p className="text-[11.5px] text-muted-foreground">{t(L("Results never include respondents’ names or accounts.", "لا تتضمن النتائج أسماء المستجيبين أو حساباتهم."))}</p>
        </>
      )}
    </div>
  );
}
