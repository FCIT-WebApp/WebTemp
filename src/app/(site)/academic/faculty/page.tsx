import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, FilterChips, IllustrativeBadge, Portrait, DraftBadge } from "@/components/site/blocks";
import { RANK_LABELS } from "@/content/illustrative";

export const metadata: Metadata = { title: "Faculty members", description: "Directory of faculty members and teaching assistants." };

const RANKS = ["professor", "associate", "assistant", "lecturer", "ta"] as const;

export default async function FacultyDirectory({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [staff, deps] = await Promise.all([items("staff_members", ctx), items("departments", ctx)]);
  const q = (one(sp, "q") ?? "").trim().toLowerCase();
  const depSlug = one(sp, "department");
  const rank = one(sp, "rank");
  const dep = deps.find((d) => d.slug === depSlug);
  const list = staff.filter((s) => (!dep || sameDept(s.dep, dep.id)) && (!rank || s.rank === rank) && (!q ||
    [tr(s.name, "en"), tr(s.name, "ar"), tr(s.specialization, "en"), tr(s.specialization, "ar")].some((v) => v.toLowerCase().includes(q))));
  const mine = viewer ? staff.find((s) => s.profileId === viewer.id) : null;
  const base = (extra: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: q || null, department: depSlug, rank, ...extra })) if (v) p.set(k, v);
    const s = p.toString();
    return `/academic/faculty${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <PageHeader lang={lang} title={t("Faculty members", "أعضاء هيئة التدريس")} eyebrow={t("Academic", "الشؤون الأكاديمية")}
        summary={t("Professors, lecturers and teaching assistants of the faculty's four departments.", "الأساتذة والمدرسون والمعيدون بالأقسام العلمية الأربعة.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Faculty members", "أعضاء هيئة التدريس") }]}
        actions={allowedActions(viewer, [
          { collection: "staff_members", mode: "add", label: { en: "Add faculty profile", ar: "إضافة ملف عضو" }, defaults: { status: "draft", dep: viewer?.departmentId ?? null }, record: { departmentId: viewer?.departmentId ?? null }, department: viewer?.role === "dept_head" ? viewer.departmentId : null },
          ...(mine ? [{ collection: "staff_members", mode: "edit" as const, id: String(mine.id), label: { en: "Edit my profile", ar: "تعديل ملفي" }, record: { departmentId: mine.dep, ownerId: mine.profileId }, ids: [String(mine.id)] }] : []),
        ])} />
      <Section>
        <form action="/academic/faculty" className="mb-5 flex max-w-xl gap-2" role="search">
          {depSlug && <input type="hidden" name="department" value={depSlug} />}
          {rank && <input type="hidden" name="rank" value={rank} />}
          <label className="relative flex-1">
            <span className="sr-only">{t("Search by name or research interest", "ابحث بالاسم أو الاهتمام البحثي")}</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input name="q" defaultValue={q} placeholder={t("Search by name or research interest", "ابحث بالاسم أو الاهتمام البحثي")} className="h-11 w-full rounded-md border border-line bg-white ps-9 pe-3 text-[14px] focus-visible:outline-2 focus-visible:outline-brand" />
          </label>
          <button type="submit" className="h-11 rounded-md bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover">{t("Search", "بحث")}</button>
        </form>
        <div className="space-y-3">
          <FilterChips lang={lang} label={t("Filter by department", "تصفية حسب القسم")} param="department" active={depSlug} base={base({ department: null })}
            options={deps.map((d) => ({ value: String(d.slug), label: tr(d.name, lang) }))} />
          <FilterChips lang={lang} label={t("Filter by rank", "تصفية حسب الدرجة")} param="rank" active={rank} base={base({ rank: null })}
            options={RANKS.map((r) => ({ value: r, label: tr(RANK_LABELS[r], lang) }))} />
        </div>
        <p className="mt-6 text-[13.5px] text-ink-soft" aria-live="polite">{t(`${list.length} result(s)`, `${list.length} نتيجة`)}</p>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-directory>
          {list.map((p) => {
            const d = deps.find((x) => sameDept(x.id, p.dep));
            return (
              <li key={p.id}>
                <Link href={`/academic/faculty/${p.slug}`} className="flex h-full gap-4 rounded-xl border border-line bg-white p-5 hover:border-brand hover:shadow-sm">
                  <Portrait name={tr(p.name, lang)} photo={p.photo} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-brand-ink">{tr(p.name, lang)}</span>
                    <span className="block text-[13px] text-ink-soft">{tr(RANK_LABELS[p.rank as keyof typeof RANK_LABELS], lang)}{d ? ` · ${tr(d.name, lang)}` : ""}</span>
                    {p.specialization && <span className="mt-1.5 line-clamp-2 block text-[12.5px] text-ink-soft">{tr(p.specialization, lang)}</span>}
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {p.illustrative && <IllustrativeBadge lang={lang} />}
                      <DraftBadge status={p.status} lang={lang} />
                      {viewer && p.profileId === viewer.id && <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-white">{t("You", "أنت")}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {!list.length && <p className="mt-6 rounded-xl border border-dashed border-line bg-white p-8 text-center text-ink-soft">{t("No faculty members match these filters.", "لا يوجد أعضاء مطابقون لهذه المعايير.")}</p>}
      </Section>
    </>
  );
}
