# Role–permission matrix (V3.2)

Generated from `src/lib/permissions/matrix.ts` — the same grants are seeded into `role_permissions` (supabase/seeds/01_rbac.sql)
and enforced by PostgreSQL RLS (`can_access`), the server actions, the demo store and the route guard.

Legend: V view · C create · E edit · D delete · A approve · P publish. Scope: none = all · ᵈ = own department · ᵒ = own records.
`·` = no access. Roles come from `user_roles` in the database; a multi-role user acts with ONE active role at a time.

## Roles

| Key | Role | Description | Privileged |
|---|---|---|---|
| `super_admin` | System Administrator / مدير النظام | Full technical control of the platform | yes |
| `dean` | Dean / عميد الكلية | Executive oversight, final approvals and publishing | yes |
| `vice_dean` | Vice Dean / وكيل الكلية | Academic and student affairs, approvals | yes |
| `faculty_admin` | Faculty Administrator / مدير شؤون الكلية | Website, documents, meetings and administration | yes |
| `quality_manager` | Quality Manager / مدير وحدة ضمان الجودة | Accreditation, evidence, strategic plan, KPIs | yes |
| `quality_member` | Quality Committee Member / عضو لجنة الجودة | Prepares evidence and follows corrective actions |  |
| `dept_head` | Department Head / رئيس القسم | Department staff, programmes, evidence and students |  |
| `program_coordinator` | Program Coordinator / منسق البرنامج | Programme content, study plans and advising |  |
| `staff` | Faculty Member / عضو هيئة التدريس | Own profile, advising, research and evidence tasks |  |
| `teaching_assistant` | Teaching Assistant / معيد / مدرس مساعد | Own profile, assigned teaching support and tasks |  |
| `admin_staff` | Staff Member / موظف إداري | Student services, labs and website content entry |  |
| `editor` | Content Editor / محرر المحتوى | Drafts website content for review |  |
| `student` | Student / طالب | Services, requests, surveys and own records |  |

## Website & academic content, quality, services, system

| Module | super_admin | dean | vice_dean | faculty_admin | quality_manager | quality_member | dept_head | program_coordinator | staff | teaching_assistant | admin_staff | editor | student |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Website pages (`pages`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | VCED | · |
| Homepage hero (`hero_slides`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | VCED | · |
| News (`news`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | VᵈCᵈEᵈ | · | · | · | VCED | VCED | · |
| Events (`events`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | VᵈCᵈEᵈ | · | · | · | VCED | VCED | · |
| Announcements (`announcements`) | VCEDAP | VCEDAP | · | VCEDAP | VCE | · | · | · | · | · | VCED | VCED | · |
| Student activities (website) (`student_activities`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | VᵈCᵈEᵈ | · | · | · | VCED | VCED | · |
| Partnerships (`partnerships`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | VCED | · |
| Units & centres (`units`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | VCED | · |
| Social links (`social_links`) | VCEDAP | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | VCED | · |
| Academic documents (regulations, study plans, quality) (`academic_documents`) | VCEDAP | VCEDAP | · | VCEDAP | VCE | · | VᵈCᵈEᵈ | VᵈCᵈEᵈ | · | · | · | VCED | · |
| Departments (`departments`) | VCEDAP | VCEDAP | V | VCE | V | V | VEᵈ | V | V | V | · | V | V |
| Academic programmes (`programs`) | VCEDAP | VCEDAP | V | VCE | V | V | VCᵈEᵈ | VCᵈEᵈ | V | V | · | V | V |
| Faculty profiles (`staff_members`) | VCEDAP | VEAP | VCE | VCE | V | V | VCᵈEᵈ | V | VEᵒ | VEᵒ | · | V | V |
| Laboratories (`labs`) | VCEDAP | VEAP | · | VCED | · | · | VᵈCᵈEᵈ | · | · | · | VCE | · | · |
| Research projects (`research_projects`) | VCEDAP | VEAP | V | · | · | · | VCᵈEᵈDᵈAᵈPᵈ | V | VCEᵒ | V | · | · | · |
| Publications (`publications`) | VCEDAP | VEAP | V | · | · | · | VCᵈEᵈ | V | VCEᵒ | V | · | · | · |
| Evidence (`evidence`) | VCEDAP | VEAP | VCE | · | VCEDAP | VCEᵒ | VᵈCᵈEᵈAᵈ | VᵈCᵈEᵒ | VᵒEᵒ | VᵒEᵒ | · | · | · |
| KPIs (`kpis`) | VCEDAP | VEAP | VCE | · | VCEDAP | V | VᵈCᵈEᵈ | V | · | · | · | · | · |
| Student records (`students`) | VCEDAP | V | VE | · | · | · | VᵈEᵈ | Vᵈ | Vᵒ | · | V | · | Vᵒ |
| Form requests (`requests`) | VCEDAP | VEAP | VEAP | · | VEAP | · | VᵈCEᵈAᵈPᵈ | VᵒC | VᵒC | VᵒC | VC | · | VᵒC |
| Contact form messages (`contact_messages`) | VCEDAP | V | · | VE | · | · | · | · | · | · | · | · | · |
| Users (`users`) | VCEDAP | V | · | VE | · | · | · | · | · | · | V | · | · |
| Roles & permissions (`security`) | VCEDAP | V | · | · | · | · | · | · | · | · | · | · | · |
| Audit log (`audit`) | VCEDAP | V | · | V | · | · | · | · | · | · | · | · | · |
| Platform settings (`settings`) | VCEDAP | · | · | VE | · | · | · | · | · | · | · | · | · |

## Rules that are not visible in the grid

- **Workflow**: content is created as *Draft*; *Submit* needs edit, *Approve* needs approve, *Publish* needs publish. Published content can be changed directly only with the publish permission; editors without it submit a **proposed revision** (`attributes.pending_revision`) that an approver applies — the public page is unchanged meanwhile (DB trigger `content_workflow_guard`).
- **Self-service profile**: the owner of a faculty profile (`faculty_profiles.profile_id`) may change biography, research interests, qualifications, publications, courses, links, office, photo, ORCID/Scholar and e-mail of the published profile without re-approval; name, rank, position, department and account link need an editor/approver.
- **Department scope** for the departments table uses the department's own id (a head edits only his department page).
- **Confidential evidence** (`quality_evidence.is_confidential`) is visible only to the responsible person, the reviewer and approvers in scope — not to every holder of evidence:view.
- **Account administration**: no self-assignment or self-deactivation; privileged roles only by holders of security.manage_permissions; super_admin only by a super_admin (DB guards + demo store).
- **Contact messages**: visitors can only submit through `submit_contact_message()` (validated, rate-limited); reading needs contact_messages:view.
- **Students** read only their own record (RLS `students` policies; demo store owner check).
