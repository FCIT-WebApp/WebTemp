import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Demo identity ============ */

export const demoStudent = {
  name: L("Omar Khaled Mostafa", "عمر خالد مصطفى"),
  id: "202304512",
  dep: L("Computer Science", "علوم الحاسب"),
  level: 4,
  advisor: L("Dr. Laila Mahmoud Saeed", "د. ليلى محمود سعيد"),
  status: L("Good Standing", "منقول بشكل طبيعي"),
  cgpa: 3.33,
  earnedCredits: 96,
  totalCredits: 144,
  email: "omar.mostafa@demo.invalid",
  phone: "+20 100 555 2214",
  gpaHistory: [
    { semester: L("Fall 23", "خريف 23"), gpa: 3.18, credits: 15 },
    { semester: L("Spring 24", "ربيع 24"), gpa: 3.31, credits: 17 },
    { semester: L("Fall 24", "خريف 24"), gpa: 3.24, credits: 16 },
    { semester: L("Spring 25", "ربيع 25"), gpa: 3.52, credits: 18 },
    { semester: L("Fall 25", "خريف 25"), gpa: 3.42, credits: 16 },
    { semester: L("Spring 26", "ربيع 26"), gpa: 3.47, credits: 14 },
  ],
};

/* ============ LMS: courses ============ */

export type LmsCourse = {
  id: string;
  code: string;
  title: LText;
  instructor: LText;
  credits: number;
  progress: number;
  attendance: number;
  grade: string;
  materialsCount: number;
  color: string;
};

export const lmsCourses: LmsCourse[] = [
  { id: "lms-1", code: "CS 301", title: L("Design & Analysis of Algorithms", "تصميم وتحليل الخوارزميات"), instructor: L("Dr. Laila Mahmoud", "د. ليلى محمود"), credits: 3, progress: 68, attendance: 92, grade: "A-", materialsCount: 24, color: "#17365D" },
  { id: "lms-2", code: "CS 310", title: L("Database Systems", "نظم قواعد البيانات"), instructor: L("Dr. Mostafa Ezzat", "د. مصطفى عزت"), credits: 4, progress: 74, attendance: 88, grade: "B+", materialsCount: 31, color: "#246B8E" },
  { id: "lms-3", code: "AI 310", title: L("Machine Learning", "تعلم الآلة"), instructor: L("Assoc. Prof. Youssef Tawfik", "أ.د. يوسف توفيق"), credits: 4, progress: 81, attendance: 96, grade: "A", materialsCount: 38, color: "#26966D" },
  { id: "lms-4", code: "CSY 305", title: L("Network Security", "أمن الشبكات"), instructor: L("Assoc. Prof. Nadia Rashed", "أ.د. نادية راشد"), credits: 3, progress: 62, attendance: 85, grade: "B", materialsCount: 22, color: "#D99A35" },
];

export type LmsAssignment = {
  id: string;
  course: string;
  title: LText;
  due: string;
  status: StatusKey;
  grade?: string;
  weight: LText;
};

export const lmsAssignments: LmsAssignment[] = [
  { id: "as-1", course: "AI 310", title: L("Assignment 3 — SVM kernels & tuning", "واجب 3 — نوى SVM والضبط"), due: "2026-11-24", status: "pending", weight: L("5% of grade", "5% من الدرجة") },
  { id: "as-2", course: "CS 301", title: L("Problem set — dynamic programming", "مجموعة مسائل — البرمجة الديناميكية"), due: "2026-11-26", status: "pending", weight: L("5% of grade", "5% من الدرجة") },
  { id: "as-3", course: "CS 310", title: L("Lab 5 — query optimization report", "معمل 5 — تقرير تحسين الاستعلامات"), due: "2026-11-15", status: "graded", grade: "9.5/10", weight: L("3% of grade", "3% من الدرجة") },
  { id: "as-4", course: "CSY 305", title: L("Firewall rules lab", "معمل قواعد الجدار الناري"), due: "2026-11-12", status: "graded", grade: "8/10", weight: L("4% of grade", "4% من الدرجة") },
  { id: "as-5", course: "AI 310", title: L("Kaggle-style mini project", "مشروع مصغر بأسلوب كاجل"), due: "2026-12-08", status: "submitted", weight: L("15% of grade", "15% من الدرجة") },
  { id: "as-6", course: "CS 310", title: L("ER modeling exercise", "تمرين نمذجة الكيانات والعلاقات"), due: "2026-11-05", status: "graded", grade: "10/10", weight: L("3% of grade", "3% من الدرجة") },
];

export const lmsQuizzes = [
  { id: "qz-1", course: "AI 310", title: L("Quiz 3 — evaluation metrics", "اختبار 3 — مقاييس التقييم"), score: "9/10", taken: "2026-11-14" },
  { id: "qz-2", course: "CS 301", title: L("Quiz 2 — graph algorithms", "اختبار 2 — خوارزميات الرسوم"), score: "8/10", taken: "2026-11-10" },
  { id: "qz-3", course: "CSY 305", title: L("Quiz 2 — symmetric crypto", "اختبار 2 — التشفير المتماثل"), score: "7/10", taken: "2026-11-08" },
];

export type Material = { id: string; course: string; title: LText; kind: LText; date: string; size: string };

export const lmsMaterials: Material[] = [
  { id: "m-1", course: "AI 310", title: L("Week 10 — Transformers, slides + notebook", "الأسبوع 10 — المحولات، شرائح ودفتر"), kind: L("Slides + Code", "شرائح + كود"), date: "2026-11-18", size: "8.2 MB" },
  { id: "m-2", course: "AI 310", title: L("Reading: Attention is All You Need", "قراءة: الانتباه هو كل ما تحتاجه"), kind: L("Paper", "ورقة"), date: "2026-11-18", size: "1.1 MB" },
  { id: "m-3", course: "CS 301", title: L("Week 10 — NP-completeness handout", "الأسبوع 10 — ملخص الاكتمال"), kind: L("Handout", "ملخص"), date: "2026-11-17", size: "640 KB" },
  { id: "m-4", course: "CS 310", title: L("Lab manual — transactions & locking", "دليل معمل — المعاملات والقفل"), kind: L("Lab", "معمل"), date: "2026-11-16", size: "1.8 MB" },
  { id: "m-5", course: "CSY 305", title: L("Wireshark capture pack", "حزم التقاط ويرشارك"), kind: L("Data", "بيانات"), date: "2026-11-15", size: "22 MB" },
  { id: "m-6", course: "CS 301", title: L("Recorded lecture — flows & matching", "محاضرة مسجلة — التدفقات والمطابقة"), kind: L("Video", "فيديو"), date: "2026-11-13", size: "184 MB" },
];

export const lmsWeeklyActivity = [
  { week: "W6", hours: 9.5 },
  { week: "W7", hours: 11 },
  { week: "W8", hours: 10.5 },
  { week: "W9", hours: 13 },
  { week: "W10", hours: 12 },
  { week: "W11", hours: 14.5 },
];

/* ============ SIS ============ */

export const schedule = [
  { day: 0, slot: 0, course: "CS 301", room: "C4-105", time: L("09:00–10:30", "09:00–10:30") },
  { day: 0, slot: 2, course: "AI 310", room: "C4-012", time: L("13:00–14:30", "13:00–14:30") },
  { day: 1, slot: 1, course: "CS 310", room: "C4-002", time: L("10:30–12:00", "10:30–12:00") },
  { day: 1, slot: 3, course: "CSY 305", room: "C4-115", time: L("14:30–16:00", "14:30–16:00") },
  { day: 2, slot: 0, course: "CS 310", room: "C4-002", time: L("09:00–10:30", "09:00–10:30") },
  { day: 2, slot: 1, course: "CS 301", room: "C4-105", time: L("10:30–12:00", "10:30–12:00") },
  { day: 3, slot: 2, course: "AI 310", room: "C4-012", time: L("13:00–14:30", "13:00–14:30") },
  { day: 3, slot: 3, course: "CSY 305", room: "C4-115", time: L("14:30–16:00", "14:30–16:00") },
];

export const dayNames: LText[] = [
  L("Sunday", "الأحد"),
  L("Monday", "الإثنين"),
  L("Tuesday", "الثلاثاء"),
  L("Wednesday", "الأربعاء"),
  L("Thursday", "الخميس"),
];

export const slotNames: LText[] = [
  L("09:00 – 10:30", "09:00 – 10:30"),
  L("10:30 – 12:00", "10:30 – 12:00"),
  L("13:00 – 14:30", "13:00 – 14:30"),
  L("14:30 – 16:00", "14:30 – 16:00"),
];

export const semesterGrades = [
  { course: "CS 301", title: L("Algorithms", "الخوارزميات"), midterm: 28, assignments: 18, quizzes: 14, final: null, letter: null },
  { course: "CS 310", title: L("Database Systems", "قواعد البيانات"), midterm: 26, assignments: 19, quizzes: 12, final: null, letter: null },
  { course: "AI 310", title: L("Machine Learning", "تعلم الآلة"), midterm: 29, assignments: 19, quizzes: 15, final: null, letter: null },
  { course: "CSY 305", title: L("Network Security", "أمن الشبكات"), midterm: 24, assignments: 16, quizzes: 11, final: null, letter: null },
];

export type SisRequest = {
  id: string;
  title: LText;
  date: string;
  status: StatusKey;
  note: LText;
};

export const sisRequests: SisRequest[] = [
  { id: "SR-118", title: L("Enrollment letter (Arabic)", "خطاب قيد (عربي)"), date: "2026-11-17", status: "approved", note: L("Delivered by email", "سُلّم بالبريد") },
  { id: "SR-104", title: L("Student ID card replacement", "بدل بطاقة الطالب"), date: "2026-11-05", status: "under_review", note: L("Printing queue", "في طابور الطباعة") },
  { id: "SR-099", title: L("Course load increase to 18 credits", "زيادة الحمل إلى 18 ساعة"), date: "2026-10-28", status: "submitted", note: L("Awaiting advisor approval", "بانتظار موافقة المرشد") },
];

export const advisingAppointments = [
  { id: "ad-1", date: "2026-11-26", time: L("11:00", "11:00"), mode: L("On-campus — C4-305", "بالكلية — C4-305"), topic: L("Spring 2027 registration plan", "خطة تسجيل ربيع 2027"), status: "scheduled" as StatusKey },
  { id: "ad-2", date: "2026-10-15", time: L("10:00", "10:00"), mode: L("Online — video call", "عن بُعد — اتصال مرئي"), topic: L("Minor in Data Science", "تخصص فرعي في علم البيانات"), status: "completed" as StatusKey },
];
