-- GENERATED FILE — do not edit by hand.
-- Source: src/content/institution.ts  ·  Regenerate: npm run db:generate-seed
-- Verified content from iu.edu.eg + placeholders marked pending_approval.
-- Rows are inserted only when missing: CMS edits are never overwritten.
begin;

insert into public.academic_years (id, starts_on, ends_on, is_current) values
  ('2025-2026', '2025-09-01', '2026-08-31', false),
  ('2026-2027', '2026-09-01', '2027-08-31', true)
on conflict (id) do nothing;

insert into public.departments (id, slug, code, name_en, name_ar, summary_en, summary_ar, sort_order, verification, source_url, status) values
  ('dept-cs', 'computer-science', 'CS', 'Computer Science', 'علوم الحاسب', null, null, 1, 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('dept-ai', 'artificial-intelligence', 'AI', 'Artificial Intelligence', 'الذكاء الاصطناعي', null, null, 2, 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('dept-is', 'information-systems', 'IS', 'Information Systems', 'نظم المعلومات', null, null, 3, 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('dept-di', 'digital-information', 'DI', 'Digital Information', 'المعلومات الرقمية', null, null, 4, 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published')
on conflict (id) do nothing;

insert into public.academic_programs (id, slug, department_id, degree_level, name_en, name_ar, summary_en, summary_ar, description_en, description_ar, credit_hours, duration_years, language_of_instruction, tracks, career_paths, verification, source_url, status) values
  ('prog-bsc-cit', 'bsc-computers-information-technology', null, 'bachelor', 'Bachelor of Science in Computers & Information Technology', 'بكالوريوس العلوم في الحاسبات وتكنولوجيا المعلومات', 'An English-taught bachelor''s programme of 145 credit hours combining core computing, specialisation and elective courses with practical training from the early levels.', 'برنامج بكالوريوس يُدرَّس باللغة الإنجليزية بإجمالي 145 ساعة معتمدة، يجمع بين مقررات الحوسبة الأساسية ومقررات التخصص والمقررات الاختيارية مع تدريب عملي منذ المستويات الأولى.', 'The programme is structured around university requirements, core computing courses (programming, databases and networks), specialisation courses (artificial intelligence, cybersecurity and data science) and electives. Students take part in hands-on labs, coding projects, internships and industry collaborations under academic supervision.', 'يتكوّن البرنامج من متطلبات الجامعة، ومقررات الحوسبة الأساسية (البرمجة وقواعد البيانات والشبكات)، ومقررات التخصص (الذكاء الاصطناعي والأمن السيبراني وعلم البيانات)، والمقررات الاختيارية. ويشارك الطلاب في المعامل التطبيقية ومشروعات البرمجة والتدريب الميداني والتعاون مع الصناعة تحت إشراف أكاديمي.', 145, null, 'English', '[{"en":"Artificial Intelligence","ar":"الذكاء الاصطناعي"},{"en":"Cybersecurity","ar":"الأمن السيبراني"},{"en":"Data Science","ar":"علم البيانات"}]'::jsonb, '[{"en":"Software development","ar":"تطوير البرمجيات"},{"en":"Data science and AI","ar":"علم البيانات والذكاء الاصطناعي"},{"en":"Cybersecurity","ar":"الأمن السيبراني"},{"en":"IT administration","ar":"إدارة تكنولوجيا المعلومات"},{"en":"Cloud and DevOps","ar":"الحوسبة السحابية وDevOps"},{"en":"UI/UX and multimedia","ar":"تصميم واجهات وتجربة المستخدم والوسائط المتعددة"},{"en":"International technology careers","ar":"العمل في شركات التكنولوجيا الدولية"}]'::jsonb, 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published')
on conflict (id) do nothing;

insert into public.cms_pages (id, slug, title_en, title_ar, summary_en, summary_ar, body_en, body_ar, sections, hero_image_url, verification, source_url, status) values
  ('page-about', 'about', 'About the Faculty', 'عن الكلية', 'The Faculty of Computers and Information Technology at Innovation University prepares future IT innovators through competency-based, English-taught education in computer science, artificial intelligence, information systems and digital information.', 'تُعِد كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار مبتكري المستقبل في تكنولوجيا المعلومات من خلال تعليم قائم على الجدارات يُدرَّس باللغة الإنجليزية في علوم الحاسب والذكاء الاصطناعي ونظم المعلومات والمعلومات الرقمية.', 'Instruction is delivered in English and aligned with Egypt Vision 2030. Students gain strong practical training through laboratories, coding projects, internships and industry collaborations, with early exposure to real projects under academic supervision.', 'تُقدَّم الدراسة باللغة الإنجليزية بما يتوافق مع رؤية مصر 2030. ويحصل الطلاب على تدريب عملي قوي من خلال المعامل ومشروعات البرمجة والتدريب الميداني والتعاون مع الصناعة، مع انخراط مبكر في مشروعات حقيقية تحت إشراف أكاديمي.', '[{"kind":"statement","title_en":"Vision","title_ar":"الرؤية","body_en":"To prepare highly qualified IT graduates capable of innovation and global competitiveness.","body_ar":"إعداد خريجين متميزين في تكنولوجيا المعلومات قادرين على الابتكار والمنافسة عالمياً."},{"kind":"statement","title_en":"Mission","title_ar":"الرسالة","body_en":"To graduate competent professionals who combine technical knowledge, practical skills and ethical values to serve the digital society.","body_ar":"تخريج كوادر مهنية كفؤة تجمع بين المعرفة التقنية والمهارات العملية والقيم الأخلاقية لخدمة المجتمع الرقمي."},{"kind":"list","title_en":"Strategic objectives","title_ar":"الأهداف الاستراتيجية","items":[{"en":"Build IT education around competencies","ar":"بناء تعليم تكنولوجيا المعلومات على أساس الجدارات"},{"en":"Strengthen industry partnerships","ar":"تعزيز الشراكات مع الصناعة"},{"en":"Promote research, artificial intelligence and innovation","ar":"دعم البحث العلمي والذكاء الاصطناعي والابتكار"},{"en":"Support digital transformation","ar":"دعم التحول الرقمي"}]}]'::jsonb, '/campus/faculty-hero.jpg', 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('page-vision', 'vision-mission', 'Vision, Mission & Objectives', 'الرؤية والرسالة والأهداف', 'The Faculty''s guiding statements as published by Innovation University.', 'التوجهات الحاكمة للكلية كما نشرتها جامعة الإبتكار.', null, null, '[{"kind":"statement","title_en":"Vision","title_ar":"الرؤية","body_en":"To prepare highly qualified IT graduates capable of innovation and global competitiveness.","body_ar":"إعداد خريجين متميزين في تكنولوجيا المعلومات قادرين على الابتكار والمنافسة عالمياً."},{"kind":"statement","title_en":"Mission","title_ar":"الرسالة","body_en":"To graduate competent professionals who combine technical knowledge, practical skills and ethical values to serve the digital society.","body_ar":"تخريج كوادر مهنية كفؤة تجمع بين المعرفة التقنية والمهارات العملية والقيم الأخلاقية لخدمة المجتمع الرقمي."},{"kind":"list","title_en":"Strategic objectives","title_ar":"الأهداف الاستراتيجية","items":[{"en":"Build IT education around competencies","ar":"بناء تعليم تكنولوجيا المعلومات على أساس الجدارات"},{"en":"Strengthen industry partnerships","ar":"تعزيز الشراكات مع الصناعة"},{"en":"Promote research, artificial intelligence and innovation","ar":"دعم البحث العلمي والذكاء الاصطناعي والابتكار"},{"en":"Support digital transformation","ar":"دعم التحول الرقمي"}]}]'::jsonb, '/campus/vision.jpg', 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('page-identity', 'identity', 'Faculty Identity', 'هوية الكلية', null, null, 'This section is awaiting official content from the Faculty. It will be published after administrative approval.', 'هذا القسم بانتظار المحتوى الرسمي من الكلية، وسيُنشر بعد اعتماده إدارياً.', '[]'::jsonb, '/campus/faculty-students.jpg', 'pending_approval', null, 'published'),
  ('page-dean', 'dean-message', 'Dean''s Message', 'كلمة العميد', null, null, 'The Dean''s welcome message is awaiting approval by the Dean''s office and will be published here once approved.', 'كلمة العميد الترحيبية بانتظار اعتماد مكتب العميد، وستُنشر هنا فور اعتمادها.', '[]'::jsonb, null, 'pending_approval', 'https://iu.edu.eg/iu-people/faculty-deans/dean-faculty-of-computers-and-information-technology/', 'published'),
  ('page-leadership', 'leadership', 'Faculty Council & Academic Leadership', 'مجلس الكلية والقيادات الأكاديمية', null, null, 'The composition of the Faculty Council is awaiting official confirmation.', 'تشكيل مجلس الكلية بانتظار التأكيد الرسمي.', '[]'::jsonb, null, 'pending_approval', null, 'published'),
  ('page-undergraduate', 'undergraduate', 'Undergraduate Study', 'الدراسة الجامعية', 'One English-taught bachelor''s programme with specialisation courses in artificial intelligence, cybersecurity and data science.', 'برنامج بكالوريوس واحد يُدرَّس باللغة الإنجليزية، مع مقررات تخصصية في الذكاء الاصطناعي والأمن السيبراني وعلم البيانات.', 'Admission requirements are published by Innovation University''s admissions office.', 'تنشر إدارة القبول بجامعة الإبتكار شروط القبول.', '[]'::jsonb, '/campus/faculty-students.jpg', 'verified', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('page-research', 'research', 'Research & Publications', 'البحث العلمي والمنشورات', 'Promoting research, artificial intelligence and innovation is one of the Faculty''s strategic objectives.', 'يُعد دعم البحث العلمي والذكاء الاصطناعي والابتكار أحد الأهداف الاستراتيجية للكلية.', 'This section is awaiting official content from the Faculty. It will be published after administrative approval.', 'هذا القسم بانتظار المحتوى الرسمي من الكلية، وسيُنشر بعد اعتماده إدارياً.', '[]'::jsonb, '/campus/innovation-hub.jpg', 'pending_approval', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('page-labs', 'laboratories', 'Laboratories & Facilities', 'المعامل والتجهيزات', 'Practical training through hands-on laboratories starts at the early levels of study.', 'يبدأ التدريب العملي في المعامل التطبيقية منذ المستويات الأولى من الدراسة.', 'The list of laboratories and their equipment is awaiting official confirmation.', 'قائمة المعامل وتجهيزاتها بانتظار التأكيد الرسمي.', '[]'::jsonb, '/campus/faculty-lab.jpg', 'pending_approval', 'https://iu.edu.eg/computer-and-information-technology', 'published'),
  ('page-activities', 'student-activities', 'Student Activities', 'الأنشطة الطلابية', null, null, 'This section is awaiting official content from the Faculty. It will be published after administrative approval.', 'هذا القسم بانتظار المحتوى الرسمي من الكلية، وسيُنشر بعد اعتماده إدارياً.', '[]'::jsonb, '/campus/community.jpg', 'pending_approval', null, 'published'),
  ('page-quality', 'quality-assurance', 'Quality Assurance', 'ضمان الجودة', null, null, 'Information about the Faculty''s quality assurance unit and accreditation status is awaiting official approval. No accreditation status is claimed on this website until it is confirmed.', 'معلومات وحدة ضمان الجودة بالكلية وحالة الاعتماد بانتظار الاعتماد الرسمي، ولا يُعلن هذا الموقع عن أي حالة اعتماد قبل تأكيدها.', '[]'::jsonb, null, 'pending_approval', null, 'published')
on conflict (id) do nothing;

insert into public.faculty_profiles (id, full_name_en, full_name_ar, academic_rank, position_en, position_ar, research_interests_en, research_interests_ar, bio_en, bio_ar, is_leadership, sort_order, status, slug, is_council_member, attributes) values
  ('fp-dean', 'Prof. Lamiaa A. Elrefaei', 'أ.د. لمياء الرفاعي', 'professor', 'Dean, Faculty of Computers and Information Technology', 'عميد كلية الحاسبات وتكنولوجيا المعلومات', 'Computer vision, multimedia security, wireless and nano networks, computational intelligence and artificial intelligence.', 'الرؤية الحاسوبية، وأمن الوسائط المتعددة، والشبكات اللاسلكية والنانوية، والذكاء الحسابي، والذكاء الاصطناعي.', 'Professor of Computer Engineering at the Faculty of Engineering at Shoubra, Benha University, where she rose from demonstrator to full professor and led the IT unit. She previously served at King Abdulaziz University in Jeddah, has been a certified reviewer for Egypt''s National Authority for Quality Assurance and Accreditation of Education (NAQAAE) since 2023, and serves on editorial boards of engineering journals.', 'أستاذ هندسة الحاسبات بكلية الهندسة بشبرا – جامعة بنها، حيث تدرجت من معيدة حتى درجة الأستاذية وأدارت وحدة تكنولوجيا المعلومات. عملت سابقاً بجامعة الملك عبد العزيز بجدة، وهي مراجِعة معتمدة لدى الهيئة القومية لضمان جودة التعليم والاعتماد منذ عام 2023، وعضو في هيئات تحرير مجلات هندسية.', true, 1, 'published', 'lamiaa-elrefaei', true, '{"verification":"verified","source_url":"https://iu.edu.eg/iu-people/faculty-deans/dean-faculty-of-computers-and-information-technology/"}'::jsonb)
on conflict (id) do nothing;

insert into public.cms_site_settings (key, group_key, value_en, value_ar, verification, source_url) values
  ('site.faculty_name', 'identity', 'Faculty of Computers and Information Technology', 'كلية الحاسبات وتكنولوجيا المعلومات', 'verified', 'https://iu.edu.eg/computer-and-information-technology'),
  ('site.university_name', 'identity', 'Innovation University', 'جامعة الإبتكار', 'verified', 'https://iu.edu.eg/'),
  ('site.tagline', 'identity', 'Preparing future IT innovators', 'نُعِد مبتكري المستقبل في تكنولوجيا المعلومات', 'verified', 'https://iu.edu.eg/computer-and-information-technology'),
  ('site.university_url', 'identity', 'https://iu.edu.eg', 'https://iu.edu.eg', 'verified', 'https://iu.edu.eg/'),
  ('contact.hotline', 'contact', '16856', '16856', 'verified', 'https://iu.edu.eg/'),
  ('contact.address', 'contact', 'Masr El Noor Street, in front of the electric train and bus terminals, 10th of Ramadan City, Egypt', 'شارع مصر النور، أمام محطة القطار الكهربائي ومحطة الأتوبيس، مدينة العاشر من رمضان، مصر', 'verified', 'https://iu.edu.eg/'),
  ('contact.email', 'contact', null, null, 'pending_approval', null),
  ('contact.map_url', 'contact', 'https://www.google.com/maps/search/?api=1&query=Innovation+University+10th+of+Ramadan', null, 'pending_approval', null),
  ('social.facebook', 'social', 'https://www.facebook.com/profile.php?id=100093019686747', null, 'verified', 'https://iu.edu.eg/'),
  ('social.instagram', 'social', 'https://www.instagram.com/Innovation_un', null, 'verified', 'https://iu.edu.eg/'),
  ('social.youtube', 'social', 'https://www.youtube.com/@InnovationUniversity1', null, 'verified', 'https://iu.edu.eg/'),
  ('social.tiktok', 'social', 'https://www.tiktok.com/@innovationuni', null, 'verified', 'https://iu.edu.eg/'),
  ('external.lms', 'external', 'https://lms.iu.edu.eg/', null, 'pending_approval', null),
  ('external.sis', 'external', 'https://sis.iu.edu.eg/', null, 'pending_approval', null),
  ('footer.about', 'footer', 'The Faculty of Computers and Information Technology at Innovation University — competency-based, English-taught IT education in 10th of Ramadan City.', 'كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار — تعليم في تكنولوجيا المعلومات قائم على الجدارات ويُدرَّس باللغة الإنجليزية في مدينة العاشر من رمضان.', 'verified', 'https://iu.edu.eg/computer-and-information-technology')
on conflict (key) do nothing;

insert into public.cms_hero_slides (id, title_en, title_ar, subtitle_en, subtitle_ar, image_url, image_alt_en, image_alt_ar, cta_label_en, cta_label_ar, cta_href, sort_order, status) values
  ('hero-1', 'Preparing future IT innovators', 'نُعِد مبتكري المستقبل في تكنولوجيا المعلومات', 'Competency-based, English-taught education in computer science, artificial intelligence, information systems and digital information.', 'تعليم قائم على الجدارات يُدرَّس باللغة الإنجليزية في علوم الحاسب والذكاء الاصطناعي ونظم المعلومات والمعلومات الرقمية.', '/campus/faculty-hero.jpg', 'Students at the Faculty of Computers and Information Technology', 'طلاب كلية الحاسبات وتكنولوجيا المعلومات', 'Explore the programme', 'تعرّف على البرنامج', '/academic/programmes', 1, 'published')
on conflict (id) do nothing;

insert into public.cms_navigation_items (id, menu, parent_id, label_en, label_ar, href, is_external, sort_order) values
  ('nav-home', 'header', null, 'Home', 'الرئيسية', '/', false, 1),
  ('nav-identity', 'header', null, 'Faculty Identity', 'هوية الكلية', '/faculty-identity', false, 2),
  ('nav-dean', 'header', null, 'Dean''s Message', 'كلمة العميد', '/dean-message', false, 3),
  ('nav-leadership', 'header', null, 'Faculty Council & Leadership', 'مجلس الكلية والقيادات', '/leadership', false, 4),
  ('nav-academic', 'header', null, 'Academic', 'الشؤون الأكاديمية', '/academic', false, 5),
  ('nav-research', 'header', null, 'Research', 'البحث العلمي', '/research', false, 6),
  ('nav-units', 'header', null, 'Units & Centres', 'الوحدات والمراكز', '/units-and-centres', false, 7),
  ('nav-partnerships', 'header', null, 'Partnerships', 'الشراكات', '/partnerships', false, 8),
  ('nav-news', 'header', null, 'News & Events', 'الأخبار والفعاليات', '/news', false, 9),
  ('nav-activities', 'header', null, 'Student Activities', 'الأنشطة الطلابية', '/student-activities', false, 10),
  ('nav-contact', 'header', null, 'Contact', 'اتصل بنا', '/contact', false, 11),
  ('ql-iu', 'quick_links', null, 'Innovation University', 'جامعة الإبتكار', 'https://iu.edu.eg/', true, 1),
  ('ql-programs', 'quick_links', null, 'Academic programmes', 'البرامج الأكاديمية', '/academic/programmes', false, 2),
  ('ql-regulations', 'quick_links', null, 'Academic regulations', 'اللائحة الأكاديمية', '/academic/regulations', false, 3),
  ('ql-quality', 'quick_links', null, 'Quality assurance', 'ضمان الجودة', '/quality-assurance', false, 4),
  ('ql-login', 'quick_links', null, 'Sign in', 'تسجيل الدخول', '/login', false, 5),
  ('ql-contact', 'quick_links', null, 'Contact the Faculty', 'تواصل مع الكلية', '/contact', false, 6)
on conflict (id) do nothing;

insert into public.cms_navigation_items (id, menu, parent_id, label_en, label_ar, href, is_external, sort_order) values
  ('nav-ac-programmes', 'header', 'nav-academic', 'Academic Programmes', 'البرامج الأكاديمية', '/academic/programmes', false, 1),
  ('nav-ac-departments', 'header', 'nav-academic', 'Departments', 'الأقسام العلمية', '/academic/departments', false, 2),
  ('nav-ac-faculty', 'header', 'nav-academic', 'Faculty Members', 'أعضاء هيئة التدريس', '/academic/faculty', false, 3),
  ('nav-ac-labs', 'header', 'nav-academic', 'Laboratories', 'المعامل', '/academic/laboratories', false, 4),
  ('nav-ac-plans', 'header', 'nav-academic', 'Study Plans', 'الخطط الدراسية', '/academic/study-plans', false, 5),
  ('nav-ac-regulations', 'header', 'nav-academic', 'Academic Regulations — Download', 'اللائحة الأكاديمية — تحميل', '/academic/regulations', false, 6),
  ('nav-un-quality', 'header', 'nav-units', 'Quality & planning', 'الجودة والتخطيط', '/units-and-centres?group=quality', false, 1),
  ('nav-un-students', 'header', 'nav-units', 'Students & graduates', 'الطلاب والخريجون', '/units-and-centres?group=students', false, 2),
  ('nav-un-community', 'header', 'nav-units', 'Innovation & community', 'الابتكار وخدمة المجتمع', '/units-and-centres?group=community', false, 3),
  ('nav-un-operations', 'header', 'nav-units', 'Technology & safety', 'التقنية والسلامة', '/units-and-centres?group=operations', false, 4),
  ('nav-quality', 'header', 'nav-units', 'Quality Assurance', 'ضمان الجودة', '/quality-assurance', false, 5),
  ('nav-ne-news', 'header', 'nav-news', 'News', 'الأخبار', '/news', false, 1),
  ('nav-ne-events', 'header', 'nav-news', 'Events', 'الفعاليات', '/events', false, 2)
on conflict (id) do nothing;

insert into public.cms_categories (id, slug, name_en, name_ar, sort_order) values
  ('cat-faculty', 'faculty-news', 'Faculty news', 'أخبار الكلية', 1),
  ('cat-research', 'research', 'Research', 'البحث العلمي', 2),
  ('cat-students', 'students', 'Students', 'الطلاب', 3),
  ('cat-events', 'events', 'Events', 'فعاليات', 4)
on conflict (id) do nothing;

insert into public.cms_social_links (id, platform, label_en, label_ar, url, is_visible, sort_order, verification) values
  ('social-facebook', 'facebook', 'Facebook', 'فيسبوك', 'https://www.facebook.com/profile.php?id=100093019686747', true, 1, 'verified'),
  ('social-instagram', 'instagram', 'Instagram', 'إنستغرام', 'https://www.instagram.com/Innovation_un', true, 2, 'verified'),
  ('social-youtube', 'youtube', 'YouTube', 'يوتيوب', 'https://www.youtube.com/@InnovationUniversity1', true, 3, 'verified'),
  ('social-tiktok', 'tiktok', 'TikTok', 'تيك توك', 'https://www.tiktok.com/@innovationuni', true, 4, 'verified')
on conflict (id) do nothing;

insert into public.partnership_categories (id, slug, name_en, name_ar, sort_order) values
  ('pc-industry', 'industry', 'Industry', 'الصناعة', 1),
  ('pc-academic', 'academic', 'Academic institutions', 'المؤسسات الأكاديمية', 2),
  ('pc-research', 'research', 'Research', 'البحث العلمي', 3),
  ('pc-technology', 'technology', 'Technology providers', 'مزودو التقنية', 4),
  ('pc-community', 'community', 'Community', 'المجتمع', 5)
on conflict (id) do nothing;

commit;
