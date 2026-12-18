"use client";

/* Rich CMS field editors (V3.2): server-validated uploads, media galleries
 * (images & videos with captions, alt text, thumbnails, ordering), PDF
 * documents with size/type, bilingual lists and tags. */

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, FileText, ImagePlus, Loader2, Plus, Trash2, Upload, Video } from "lucide-react";
import type { UploadResult } from "@/server/actions/uploads";
import { uploadFile } from "@/lib/direct-upload";
import { useLang, L, type LText } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type MediaItem = {
  id: string; type: "image" | "video" | "embed"; url: string; thumbnail?: string | null;
  caption?: LText | null; alt?: LText | null; order?: number;
};
export type DocFile = { url: string; name: string; size: number; type: string; path?: string };

const ERRORS: Record<string, LText> = {
  file_type: L("This file type is not allowed.", "نوع الملف غير مسموح."),
  file_size: L("The file is too large.", "حجم الملف كبير جداً."),
  file_content: L("The file content does not match its type.", "محتوى الملف لا يطابق نوعه."),
  permission_denied: L("You may not upload files here.", "لا تملك صلاحية رفع ملفات هنا."),
  auth_required: L("Please sign in again.", "يرجى تسجيل الدخول مرة أخرى."),
};

export function formatBytes(n: number): string {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** File picker that uploads through the validated server action. */
export function UploadButton({ collection, kind, accept, label, onDone }: {
  collection: string; kind: "image" | "video" | "pdf"; accept: string; label: LText; onDone: (f: DocFile) => void;
}) {
  const { t } = useLang();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-input px-3 text-[12.5px] font-semibold hover:bg-accent">
        {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />}
        {t(label)}
        <input type="file" accept={accept} className="sr-only" disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            start(async () => {
              const res: UploadResult = await uploadFile(file, { target: "site", collection, kind });
              if (res.ok) onDone(res.file);
              else setError(t(ERRORS[res.error] ?? L("Upload failed.", "فشل الرفع.")));
            });
          }} />
      </label>
      {error && <span role="alert" className="text-[11.5px] text-danger">{error}</span>}
    </span>
  );
}

/** Single image: URL + upload + preview. */
export function ImageField({ value, onChange, collection }: { value: string | null; onChange: (v: string) => void; collection: string }) {
  const { t } = useLang();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Input className="min-w-0 flex-1" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="/illustrations/… or https://…" />
        <UploadButton collection={collection} kind="image" accept="image/jpeg,image/png,image/webp,image/avif" label={L("Upload image", "رفع صورة")} onDone={(f) => onChange(f.url)} />
      </div>
      {value && <img src={value} alt="" className="h-20 w-32 rounded-lg border border-border object-cover" />}
      <p className="text-[10.5px] text-muted-foreground">{t(L("JPEG, PNG, WebP or AVIF, up to 10 MB. Type and content are checked on the server.", "JPEG أو PNG أو WebP أو AVIF حتى 10 م.ب. يتحقق الخادم من النوع والمحتوى."))}</p>
    </div>
  );
}

/** PDF document with name, size and type (upload or replace). */
export function DocumentField({ value, onChange, collection }: { value: DocFile | null; onChange: (v: DocFile | null) => void; collection: string }) {
  const { t } = useLang();
  return (
    <div className="space-y-2 rounded-md border border-border p-3">
      {value ? (
        <div className="flex items-center gap-3">
          <FileText className="size-8 shrink-0 text-danger" aria-hidden />
          <div className="min-w-0 flex-1 text-[12.5px]">
            <a href={value.url} target="_blank" rel="noreferrer" className="block truncate font-semibold text-brand-ink hover:underline">{value.name}</a>
            <span className="text-muted-foreground">PDF · {formatBytes(value.size)}</span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>{t(L("Remove", "إزالة"))}</Button>
        </div>
      ) : (
        <p className="text-[12.5px] text-muted-foreground">{t(L("No file attached yet.", "لم يُرفق ملف بعد."))}</p>
      )}
      <UploadButton collection={collection} kind="pdf" accept="application/pdf" label={value ? L("Replace PDF", "استبدال الملف") : L("Upload PDF", "رفع ملف PDF")} onDone={(f) => onChange(f)} />
      <p className="text-[10.5px] text-muted-foreground">{t(L("PDF only, up to 25 MB.", "ملفات PDF فقط حتى 25 م.ب."))}</p>
    </div>
  );
}

/** Ordered gallery of images and videos with bilingual captions and alt text. */
export function MediaListField({ value, onChange, collection }: { value: MediaItem[] | null; onChange: (v: MediaItem[]) => void; collection: string }) {
  const { t } = useLang();
  const list = [...(value ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const set = (next: MediaItem[]) => onChange(next.map((m, i) => ({ ...m, order: i + 1 })));
  const patch = (i: number, p: Partial<MediaItem>) => set(list.map((m, j) => (j === i ? { ...m, ...p } : m)));
  const move = (i: number, d: -1 | 1) => { const n = [...list]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(n); };
  const add = (type: MediaItem["type"], url = "") => set([...list, { id: `m-${Date.now().toString(36)}`, type, url, caption: { en: "", ar: "" }, alt: { en: "", ar: "" } }]);
  return (
    <div className="space-y-3" data-testid="media-editor">
      {list.length === 0 && <p className="text-[12.5px] text-muted-foreground">{t(L("No images or videos yet.", "لا توجد صور أو فيديوهات بعد."))}</p>}
      {list.map((m, i) => (
        <div key={m.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[96px_1fr]">
          <div className="flex flex-col items-center gap-1">
            {m.type === "image" && m.url ? <img src={m.url} alt="" className="h-16 w-24 rounded border border-border object-cover" />
              : <span className="flex h-16 w-24 items-center justify-center rounded border border-border bg-muted"><Video className="size-5 text-muted-foreground" aria-hidden /></span>}
            <span className="text-[10.5px] font-semibold uppercase text-muted-foreground">{m.type} · {i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" size="icon" variant="ghost" className="size-7" onClick={() => move(i, -1)} aria-label={t(L("Move up", "تحريك لأعلى"))}><ArrowUp className="size-3.5" /></Button>
              <Button type="button" size="icon" variant="ghost" className="size-7" onClick={() => move(i, 1)} aria-label={t(L("Move down", "تحريك لأسفل"))}><ArrowDown className="size-3.5" /></Button>
              <Button type="button" size="icon" variant="ghost" className="size-7 text-danger" onClick={() => set(list.filter((_, j) => j !== i))} aria-label={t(L("Remove", "إزالة"))}><Trash2 className="size-3.5" /></Button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input className="sm:col-span-2" value={m.url} onChange={(e) => patch(i, { url: e.target.value })} placeholder={m.type === "embed" ? "https://www.youtube.com/embed/…" : "URL"} aria-label="URL" />
            {m.type !== "image" && <Input className="sm:col-span-2" value={m.thumbnail ?? ""} onChange={(e) => patch(i, { thumbnail: e.target.value })} placeholder={t(L("Thumbnail image URL", "رابط الصورة المصغرة"))} />}
            <Input value={m.caption?.en ?? ""} onChange={(e) => patch(i, { caption: { en: e.target.value, ar: m.caption?.ar ?? "" } })} placeholder="Caption (English)" />
            <Input dir="rtl" value={m.caption?.ar ?? ""} onChange={(e) => patch(i, { caption: { en: m.caption?.en ?? "", ar: e.target.value } })} placeholder="التعليق (العربية)" />
            <Input value={m.alt?.en ?? ""} onChange={(e) => patch(i, { alt: { en: e.target.value, ar: m.alt?.ar ?? "" } })} placeholder={m.type === "image" ? "Alt text (required)" : "Description"} />
            <Input dir="rtl" value={m.alt?.ar ?? ""} onChange={(e) => patch(i, { alt: { en: m.alt?.en ?? "", ar: e.target.value } })} placeholder="النص البديل" />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <UploadButton collection={collection} kind="image" accept="image/jpeg,image/png,image/webp,image/avif" label={L("Upload image", "رفع صورة")} onDone={(f) => add("image", f.url)} />
        <UploadButton collection={collection} kind="video" accept="video/mp4,video/webm" label={L("Upload video", "رفع فيديو")} onDone={(f) => add("video", f.url)} />
        <Button type="button" variant="outline" size="sm" onClick={() => add("image")} className="gap-1"><ImagePlus className="size-3.5" />{t(L("Image by URL", "صورة برابط"))}</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => add("embed")} className="gap-1"><Plus className="size-3.5" />{t(L("Video link", "رابط فيديو"))}</Button>
      </div>
    </div>
  );
}

/** Bilingual list: one item per line in each language. */
export function LangListField({ value, onChange }: { value: LText[] | null; onChange: (v: LText[]) => void }) {
  const list = value ?? [];
  const en = list.map((x) => x.en ?? "").join("\n");
  const ar = list.map((x) => x.ar ?? "").join("\n");
  const update = (nextEn: string, nextAr: string) => {
    const a = nextEn.split("\n"); const b = nextAr.split("\n");
    const n = Math.max(a.length, b.length);
    onChange(Array.from({ length: n }, (_, i) => ({ en: a[i] ?? "", ar: b[i] ?? "" })).filter((x) => x.en.trim() || x.ar.trim()));
  };
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Textarea rows={4} value={en} onChange={(e) => update(e.target.value, ar)} placeholder="One item per line (English)" aria-label="English items" />
      <Textarea rows={4} dir="rtl" value={ar} onChange={(e) => update(en, e.target.value)} placeholder="عنصر في كل سطر (العربية)" aria-label="Arabic items" />
    </div>
  );
}

/** Comma-separated tags. */
export function TagsField({ value, onChange }: { value: string[] | null; onChange: (v: string[]) => void }) {
  return <Input value={(value ?? []).join(", ")} onChange={(e) => onChange(e.target.value.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean))} placeholder="ai, labs, students" />;
}
