import { L, type LText } from "../i18n-core";

/** Sample notifications shown in DEMO mode only (live mode reads the notifications table). */
export const DEMO_NOTIFICATIONS: { id: string; title: LText; portal: string; page: string }[] = [
  { id: "n1", title: L("Evidence submitted for review — Standard 5.1", "دليل قُدِّم للمراجعة — المعيار 5.1"), portal: "quality", page: "review" },
  { id: "n2", title: L("News draft awaiting approval", "مسودة خبر بانتظار الاعتماد"), portal: "college", page: "cms" },
  { id: "n3", title: L("Course evaluation survey closes in 3 days", "استبيان تقييم المقررات يُغلق خلال 3 أيام"), portal: "surveys", page: "library" },
  { id: "n4", title: L("A task assigned to you is due soon", "مهمة مسندة إليك يقترب موعدها"), portal: "dashboard", page: "" },
];
