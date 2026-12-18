"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, Presentation } from "lucide-react";
import { useUI } from "@/lib/store";
import { useLang, L, type LText } from "@/lib/i18n";

const steps: { n: number; title: LText; portal: string; page: string; params?: Record<string, string> }[] = [
  { n: 1, title: L("Open the main dashboard — executive KPIs at a glance", "افتح لوحة القيادة الرئيسية — مؤشرات تنفيذية بنظرة واحدة"), portal: "dashboard", page: "" },
  { n: 2, title: L("College Home — About & Identity and the Dean's Message", "الصفحة الرئيسية للكلية — عن الكلية وكلمة العميد"), portal: "college", page: "home" },
  { n: 3, title: L("Staff Portal — open an academic profile", "بوابة التدريس — افتح ملفاً أكاديمياً"), portal: "staff", page: "profile", params: { staff: "stf-01" } },
  { n: 4, title: L("Quality Portal — inspect an accreditation standard", "بوابة الجودة — افحص معيار اعتماد"), portal: "quality", page: "standards", params: { std: "s1" } },
  { n: 5, title: L("Evidence documents and completion percentages", "وثائق الأدلة ونسب الإنجاز"), portal: "quality", page: "evidence" },
  { n: 6, title: L("Strategic Plan — progress indicators and gaps", "الخطة الاستراتيجية — مؤشرات التقدم والفجوات"), portal: "quality", page: "strategic" },
  { n: 7, title: L("Submit a sample electronic request", "قدّم طلباً إلكترونياً تجريبياً"), portal: "forms", page: "submit" },
  { n: 8, title: L("Display survey analytics", "اعرض تحليلات الاستبيانات"), portal: "surveys", page: "analytics" },
  { n: 9, title: L("Explore the dynamic academic regulations engine", "استكشف محرك اللوائح الأكاديمية الديناميكي"), portal: "regulations", page: "rules" },
  { n: 10, title: L("Finish with the Executive Dashboard", "اختم بلوحة القيادة التنفيذية"), portal: "reports", page: "overview" },
];

export function DemoGuide() {
  const { t } = useLang();
  const open = useUI((s) => s.guideOpen);
  const setOpen = useUI((s) => s.setGuideOpen);
  const navigate = useUI((s) => s.navigate);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Presentation className="size-5 text-gold" />
            {t({ en: "Presentation demo guide", ar: "دليل العرض التجريبي" })}
          </DialogTitle>
          <DialogDescription>
            {t({
              en: "A 10-step walkthrough for presenting the platform to the Dean and university leadership. Click any step to jump to it.",
              ar: "جولة من 10 خطوات لعرض المنصة على العميد وقيادة الجامعة. اضغط أي خطوة للانتقال إليها.",
            })}
          </DialogDescription>
        </DialogHeader>
        <ol className="max-h-[55vh] space-y-1.5 overflow-y-auto pe-1 scrollbar-slim">
          {steps.map((s) => (
            <li key={s.n}>
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 h-auto py-2.5 px-3 text-start"
                onClick={() => {
                  navigate(s.portal, s.page, s.params);
                  setOpen(false);
                }}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">
                  {s.n}
                </span>
                <span className="flex-1 text-[13px] font-medium leading-snug">{t(s.title)}</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </Button>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
