import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ClipboardList, Download, FlaskConical, GraduationCap, Users } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { PageHeader, Section, tr, ForYou } from "@/components/site/blocks";
import { workspaceGroups } from "@/components/site/workspace-menu";

export const metadata: Metadata = { title: "Academic", description: "Programmes, departments, faculty, laboratories, study plans and regulations." };

export default async function AcademicPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const [deps, staff, labs, programs, docs] = await Promise.all([items("departments", ctx), items("staff_members", ctx), items("labs", ctx), items("programs", ctx), items("academic_documents", ctx)]);
  const tiles = [
    { href: "/academic/programmes", icon: GraduationCap, en: "Programmes", ar: "البرامج", count: programs.length, den: "Bachelor's programme and specialisations", dar: "برنامج البكالوريوس وتخصصاته" },
    { href: "/academic/departments", icon: Building2, en: "Departments", ar: "الأقسام", count: deps.length, den: "Four academic departments", dar: "أربعة أقسام علمية" },
    { href: "/academic/faculty", icon: Users, en: "Faculty members", ar: "أعضاء هيئة التدريس", count: staff.length, den: "Directory and profiles", dar: "الدليل والملفات" },
    { href: "/academic/laboratories", icon: FlaskConical, en: "Laboratories", ar: "المعامل", count: labs.length, den: "Teaching and research labs", dar: "معامل التدريس والبحث" },
    { href: "/academic/study-plans", icon: ClipboardList, en: "Study plans", ar: "الخطط الدراسية", count: docs.filter((d) => d.category === "study_plan").length, den: "Plans by specialisation", dar: "الخطط حسب التخصص" },
    { href: "/academic/regulations", icon: Download, en: "Academic regulations", ar: "اللائحة الأكاديمية", count: docs.filter((d) => d.category === "regulations").length, den: "Download the regulations", dar: "تحميل اللائحة" },
  ];
  const academicTools = viewer ? workspaceGroups(viewer).filter((g) => ["academics", "services"].includes(g.id)).flatMap((g) => g.items) : [];
  return (
    <>
      <PageHeader lang={lang} title={t("Academic", "الشؤون الأكاديمية")} eyebrow={t("Study at FCIT", "الدراسة بالكلية")}
        summary={t("Everything about studying at the Faculty of Computers & Information Technology.", "كل ما يخص الدراسة بكلية الحاسبات وتكنولوجيا المعلومات.")} crumbs={[{ label: t("Academic", "الشؤون الأكاديمية") }]} />
      <Section>
        {academicTools.length > 0 && viewer && (
          <div className="mb-8"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Your academic tools", "أدواتك الأكاديمية")}>
            <ul className="flex flex-wrap gap-2">{academicTools.map((it) => <li key={it.href}><Link href={it.href} className="inline-block rounded-full border border-brand/25 bg-white px-3 py-1 text-[13px] text-brand-ink hover:border-brand">{tr(it.label, lang)}</Link></li>)}</ul>
          </ForYou></div>
        )}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((x) => (
            <li key={x.href}>
              <Link href={x.href} className="group flex h-full flex-col rounded-2xl border border-line bg-white p-6 hover:border-brand hover:shadow-[0_18px_40px_-26px_rgba(36,26,58,0.5)]">
                <span className="flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white"><x.icon className="size-6" aria-hidden /></span>
                <span className="mt-4 font-display text-[1.3rem] font-semibold text-brand-ink">{t(x.en, x.ar)}</span>
                <span className="mt-1 text-[14px] text-ink-soft">{t(x.den, x.dar)}</span>
                <span className="mt-auto pt-4 text-[13px] font-semibold text-brand">{x.count} {t("items", "عنصر")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
