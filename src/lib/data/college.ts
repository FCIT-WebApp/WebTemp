
import { L, type LText, type StatusKey } from "../i18n-core";

/* ============================================================
 * College Portal — V2 content-managed entities
 * (videos, gallery, testimonials, student life, org charts)
 * All seeded demo content; managed at runtime via the
 * collections layer and CRUD manager.
 * ============================================================ */

export type VideoItem = {
  id: string;
  title: LText;
  description: LText;
  kind: "embed" | "upload";
  url: string; // YouTube embed URL or uploaded file path (demo)
  poster: string;
  category: LText;
  status: StatusKey;
};

export const videoItems: VideoItem[] = [
  {
    id: "vid1",
    title: L("Innovation University — Campus Tour", "جامعة الإبتكار — جولة داخل الحرم الجامعي"),
    description: L(
      "A walk through the Innovation Hub, laboratories, library and student spaces at the 10th of Ramadan campus.",
      "جولة في مركز الابتكار والمعامل والمكتبة والمساحات الطلابية بحرم مدينة العاشر من رمضان."
    ),
    kind: "embed",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    poster: "/campus/home-hero.jpg",
    category: L("Campus", "الحرم الجامعي"),
    status: "active",
  },
  {
    id: "vid2",
    title: L("Faculty of Computers & IT — Introduction", "كلية الحاسبات وتكنولوجيا المعلومات — تعريف بالكلية"),
    description: L(
      "Programs, labs and industry partnerships of the Faculty of Computers and Information Technology.",
      "البرامج والمعامل والشراكات الصناعية بكلية الحاسبات وتكنولوجيا المعلومات."
    ),
    kind: "embed",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    poster: "/campus/faculty-hero.jpg",
    category: L("Faculty", "الكلية"),
    status: "active",
  },
  {
    id: "vid3",
    title: L("Student Life at IU", "الحياة الطلابية في الجامعة"),
    description: L(
      "Clubs, sports, competitions and community activities that shape the IU experience.",
      "الأندية والرياضة والمسابقات والأنشطة المجتمعية التي تصنع تجربة الطلاب."
    ),
    kind: "embed",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    poster: "/campus/campus-living.jpg",
    category: L("Students", "الطلاب"),
    status: "active",
  },
];

export type GalleryItem = {
  id: string;
  title: LText;
  image: string;
  album: LText;
  date: string;
  status: StatusKey;
};

export const galleryItems: GalleryItem[] = [
  { id: "g1", title: L("Innovation Hub — Main Atrium", "مركز الابتكار — البهو الرئيسي"), image: "/campus/innovation-hub.jpg", album: L("Campus", "الحرم الجامعي"), date: "2026-10-02", status: "active" },
  { id: "g2", title: L("Campus Living", "الحياة داخل الحرم"), image: "/campus/campus-living.jpg", album: L("Campus", "الحرم الجامعي"), date: "2026-09-28", status: "active" },
  { id: "g3", title: L("Sports & Fitness Center", "مركز الرياضة واللياقة"), image: "/campus/sports.jpg", album: L("Sports", "الرياضة"), date: "2026-09-20", status: "active" },
  { id: "g4", title: L("CS Laboratories Wing", "جناح معامل علوم الحاسب"), image: "/campus/faculty-lab.jpg", album: L("Faculty", "الكلية"), date: "2026-10-11", status: "active" },
  { id: "g5", title: L("Students in the AI Lab", "طلاب داخل معمل الذكاء الاصطناعي"), image: "/campus/faculty-students.jpg", album: L("Faculty", "الكلية"), date: "2026-10-14", status: "active" },
  { id: "g6", title: L("Opening Ceremony 2026", "حفل الافتتاح 2026"), image: "/campus/home-hero.jpg", album: L("Events", "الفعاليات"), date: "2026-09-05", status: "active" },
  { id: "g7", title: L("Community Engagement Day", "يوم خدمة المجتمع"), image: "/campus/community.jpg", album: L("Events", "الفعاليات"), date: "2026-08-24", status: "active" },
  { id: "g8", title: L("Vision Wall — Research Expo", "جدار الرؤية — معرض البحث العلمي"), image: "/campus/vision.jpg", album: L("Research", "البحث العلمي"), date: "2026-10-30", status: "active" },
];

export type TestimonialItem = {
  id: string;
  name: LText;
  role: LText;
  quote: LText;
  rating: number;
  status: StatusKey;
};

export const testimonials: TestimonialItem[] = [
  { id: "t1", name: L("Mohamed Adel", "محمد عادل"), role: L("Class of 2025 — Software Engineer, Nile Tech", "دفعة 2025 — مهندس برمجيات، نايل تك"), quote: L("The practical projects and lab hours made my transition to industry seamless. I graduated with a real portfolio.", "المشاريع العملية وساعات المعامل جعلت انتقالي للصناعة سلساً. تخرجت بمعرض أعمال حقيقي."), rating: 5, status: "approved" },
  { id: "t2", name: L("Sara El-Sharkawy", "سارة الشرقاوي"), role: L("Class of 2024 — Data Scientist, Delta Bank", "دفعة 2024 — عالمة بيانات، بنك الدلتا"), quote: L("The AI specialization tracks and faculty mentorship shaped my career more than any course could alone.", "مسارات تخصص الذكاء الاصطناعي وإشراف هيئة التدريس شكّلا مساري المهني أكثر من أي مقرر بمفرده."), rating: 5, status: "approved" },
  { id: "t3", name: L("Kareem Nabil", "كريم نبيل"), role: L("Level 4 — CS Department", "المستوى الرابع — قسم علوم الحاسب"), quote: L("From hackathons to the student tech club, there is always something happening that pushes you forward.", "من الهاكاثونات إلى نادي التقنية الطلابي، هناك دائماً ما يدفعك للأمام."), rating: 4, status: "pending" },
];

export type StudentLifeItem = {
  id: string;
  category:
    | "hubs" | "living" | "sports" | "library" | "cafeterias" | "testimonials" | "clubs";
  title: LText;
  description: LText;
  image: string;
  status: StatusKey;
};

export const studentLife: StudentLifeItem[] = [
  { id: "sl1", category: "hubs", title: L("Innovation Hub", "مركز الابتكار"), description: L("Modern collaborative spaces, maker corners and innovation studios for student projects.", "مساحات تعاون حديثة وأركان تصنيع واستوديوهات ابتكار لمشاريع الطلاب."), image: "/campus/innovation-hub.jpg", status: "active" },
  { id: "sl2", category: "hubs", title: L("Student Community Areas", "المساحات الطلابية المشتركة"), description: L("Lounges and group-study zones across the campus buildings.", "صالات ومناطق دراسة جماعية في مباني الحرم الجامعي."), image: "/campus/campus-living.jpg", status: "active" },
  { id: "sl3", category: "living", title: L("Student Accommodation", "الإقامة الطلابية"), description: L("On-campus dorms with full services, security and meal plans.", "مبانٍ سكنية داخل الحرم بخدمات كاملة وأمن وخطط وجبات."), image: "/campus/campus-living.jpg", status: "active" },
  { id: "sl4", category: "living", title: L("Transportation", "المواصلات"), description: L("Shuttle lines connecting the campus to Cairo and Belbes terminals.", "خطوط نقل تربط الحرم بمحطات القاهرة والبليبس."), image: "/campus/home-hero.jpg", status: "active" },
  { id: "sl5", category: "sports", title: L("Sports Center", "المركز الرياضي"), description: L("Indoor courts, gym and fitness programs for all students.", "ملاعب داخلية وصالة رياضية وبرامج لياقة لجميع الطلاب."), image: "/campus/sports.jpg", status: "active" },
  { id: "sl6", category: "sports", title: L("Student Competitions", "المسابقات الطلابية"), description: L("University leagues in football, table tennis and esports.", "دورات جامعية في كرة القدم وتنس الطاولة والرياضات الإلكترونية."), image: "/campus/sports.jpg", status: "active" },
  { id: "sl7", category: "library", title: L("Main Library", "المكتبة الرئيسية"), description: L("Print and digital collections, quiet zones and group rooms — Sunday to Thursday, 9:00–19:00.", "مقتنيات ورقية ورقمية ومناطق هدوء وغرف جماعية — الأحد إلى الخميس، 9:00–19:00."), image: "/campus/vision.jpg", status: "active" },
  { id: "sl8", category: "cafeterias", title: L("Main Cafeteria", "الكافتيريا الرئيسية"), description: L("Hot meals, snacks and study-friendly seating — 8:00–20:00.", "وجبات ساخنة ومشروبات ومقاعد مناسبة للدراسة — 8:00–20:00."), image: "/campus/community.jpg", status: "active" },
  { id: "sl9", category: "clubs", title: L("Tech Club", "النادي التقني"), description: L("Weekly meetups, coding battles and industry tech talks.", "لقاءات أسبوعية ومسابقات برمجة وأحاديث تقنية مع الصناعة."), image: "/campus/faculty-students.jpg", status: "active" },
  { id: "sl10", category: "clubs", title: L("Robotics Club", "نادي الروبوتات"), description: L("Builds competition robots and hosts the annual IU RoboDay.", "يبني روبوتات المسابقات وينظم يوم الروبوتات السنوي."), image: "/campus/faculty-lab.jpg", status: "active" },
];

export type OrgChart = {
  id: string;
  title: LText;
  description: LText;
  file: string; // demo asset path; in production a Supabase Storage link
  format: "pdf" | "image";
  uploadedAt: string;
  status: StatusKey;
};

export const orgCharts: OrgChart[] = [
  {
    id: "oc1",
    title: L("Faculty Organizational Chart 2026/2027", "الهيكل التنظيمي للكلية 2026/2027"),
    description: L("Full hierarchy: Dean office, vice deans, departments and administrative units.", "التسلسل الكامل: مكتب العميد، الوكالات، الأقسام العلمية والوحدات الإدارية."),
    file: "/documents/org-chart-2026.pdf",
    format: "pdf",
    uploadedAt: "2026-09-01",
    status: "approved",
  },
  {
    id: "oc2",
    title: L("Quality Units Structure", "هيكل وحدات الجودة"),
    description: L("Quality assurance unit, committees and reporting lines.", "وحدة ضمان الجودة واللجان وخطوط التقارير."),
    file: "/documents/quality-org.pdf",
    format: "pdf",
    uploadedAt: "2026-08-18",
    status: "approved",
  },
];
