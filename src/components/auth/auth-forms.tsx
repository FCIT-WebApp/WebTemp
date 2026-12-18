"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react";
import {
  signInAction, requestPasswordResetAction, updatePasswordAction, type AuthActionState,
} from "@/server/actions/auth";
import { AUTH_MESSAGES } from "@/lib/auth-messages";
import { loc, type Lang } from "@/lib/i18n-core";
import { cn } from "@/lib/utils";

const initial: AuthActionState = { ok: false };

function Submit({ children, pendingLabel }: { children: React.ReactNode; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-80">
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

function Field({ id, label, type = "text", autoComplete, invalid, describedBy, required = true }: {
  id: string; label: string; type?: string; autoComplete?: string; invalid?: boolean; describedBy?: string; required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-semibold text-brand-ink">{label}</label>
      <input id={id} name={id} type={type} autoComplete={autoComplete} required={required}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? describedBy : undefined}
        dir={type === "email" ? "ltr" : undefined}
        className={cn("h-12 w-full rounded-md border bg-white px-3 text-[15px] outline-none transition-colors focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25",
          invalid ? "border-danger" : "border-input")} />
    </div>
  );
}

function Message({ state, lang }: { state: AuthActionState; lang: Lang }) {
  if (!state.code) return null;
  const good = state.ok;
  return (
    <p id="auth-message" role={good ? "status" : "alert"}
      className={cn("flex items-start gap-2 rounded-md border px-3 py-2.5 text-[13.5px]",
        good ? "border-success/30 bg-success/5 text-success" : "border-danger/30 bg-danger/5 text-danger")}>
      {good ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> : <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />}
      {loc(AUTH_MESSAGES[state.code] ?? AUTH_MESSAGES.unknown, lang)}
    </p>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in form. Credentials are posted to a server action and handed to
 * Supabase Auth; nothing is stored in the browser. "Remember me" only decides
 * whether the HTTP-only session cookies outlive the browser session.
 */
export function LoginForm({ lang, next, notice }: { lang: Lang; next: string | null; notice?: "link" | "expired" | "signed_out" | null }) {
  const [state, action] = useActionState(signInAction, initial);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const ar = lang === "ar";
  const msg = {
    emailRequired: ar ? "أدخل بريدك الإلكتروني الجامعي." : "Enter your university e-mail.",
    emailInvalid: ar ? "أدخل بريداً إلكترونياً صحيحاً، مثل name@iu.edu.eg." : "Enter a valid e-mail address, e.g. name@iu.edu.eg.",
    passwordRequired: ar ? "أدخل كلمة المرور." : "Enter your password.",
  };

  const validate = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const e: typeof errors = {};
    if (!email) e.email = msg.emailRequired;
    else if (!EMAIL_RE.test(email)) e.email = msg.emailInvalid;
    if (!password) e.password = msg.passwordRequired;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const shown: AuthActionState = state.code ? state
    : notice === "link" ? { ok: false, code: "unknown" }
    : notice === "expired" ? { ok: false, code: "session_expired" }
    : notice === "signed_out" ? { ok: true, code: "signed_out" }
    : state;

  const emailInvalid = !!errors.email || state.field === "email";
  const passwordInvalid = !!errors.password || state.field === "password";

  return (
    <form action={action} noValidate className="space-y-5" data-testid="login-form"
      onSubmit={(e) => { if (!validate(e.currentTarget)) e.preventDefault(); }}>
      {next && <input type="hidden" name="next" value={next} />}
      <Message state={shown} lang={lang} />

      <div>
        <label htmlFor="email" className="mb-1.5 block text-[13.5px] font-semibold text-brand-ink">
          {ar ? "البريد الإلكتروني الجامعي" : "University e-mail"}
        </label>
        {/* E-mail addresses are always left-to-right, also on the Arabic page. */}
        <div className="relative" dir="ltr">
          <Mail className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
          <input id="email" name="email" type="email" inputMode="email" autoComplete="username" required dir="ltr"
            placeholder="name@iu.edu.eg"
            aria-invalid={emailInvalid || undefined} aria-describedby={errors.email ? "email-error" : state.field === "email" ? "auth-message" : undefined}
            onInput={() => errors.email && setErrors((x) => ({ ...x, email: undefined }))}
            className={cn("h-12 w-full rounded-md border bg-white pe-3 ps-10 text-[15px] outline-none transition-colors placeholder:text-ink-soft/60 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25",
              emailInvalid ? "border-danger" : "border-input")} />
        </div>
        {errors.email && <p id="email-error" className="mt-1.5 text-[13px] text-danger">{errors.email}</p>}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-[13.5px] font-semibold text-brand-ink">{ar ? "كلمة المرور" : "Password"}</label>
          <Link href="/auth/reset" className="text-[13px] font-medium text-brand hover:underline">{ar ? "نسيت كلمة المرور؟" : "Forgot password?"}</Link>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required
            aria-invalid={passwordInvalid || undefined} aria-describedby={errors.password ? "password-error" : state.field === "password" ? "auth-message" : undefined}
            onInput={() => errors.password && setErrors((x) => ({ ...x, password: undefined }))}
            className={cn("h-12 w-full rounded-md border bg-white pe-12 ps-10 text-[15px] outline-none transition-colors focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25",
              passwordInvalid ? "border-danger" : "border-input")} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-controls="password"
            aria-label={show ? (ar ? "إخفاء كلمة المرور" : "Hide password") : (ar ? "إظهار كلمة المرور" : "Show password")}
            className="absolute end-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-soft hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">
            {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
          </button>
        </div>
        {errors.password && <p id="password-error" className="mt-1.5 text-[13px] text-danger">{errors.password}</p>}
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] text-ink">
        <input type="checkbox" name="remember" className="mt-0.5 size-4 rounded border-input accent-[var(--brand)]" />
        <span>
          {ar ? "تذكرني على هذا الجهاز" : "Remember me on this device"}
          <span className="block text-[12.5px] text-ink-soft">
            {ar ? "بدونها تنتهي الجلسة عند إغلاق المتصفح. لا تُحفظ كلمة المرور." : "Without it, the session ends when the browser closes. Your password is never stored."}
          </span>
        </span>
      </label>

      <Submit pendingLabel={ar ? "جارٍ التحقق…" : "Signing in…"}>{ar ? "تسجيل الدخول" : "Sign in"}</Submit>
    </form>
  );
}

export function ResetRequestForm({ lang }: { lang: Lang }) {
  const [state, action] = useActionState(requestPasswordResetAction, initial);
  const ar = lang === "ar";
  return (
    <form action={action} className="space-y-4">
      <Message state={state} lang={lang} />
      <Field id="email" type="email" autoComplete="email" label={ar ? "البريد الإلكتروني الجامعي" : "University e-mail"} invalid={state.field === "email"} describedBy="auth-message" />
      <Submit>{ar ? "إرسال رابط إعادة التعيين" : "Send reset link"}</Submit>
      <p className="text-center text-[13.5px]"><Link href="/login" className="font-medium text-brand-ink hover:underline">{ar ? "العودة لتسجيل الدخول" : "Back to sign in"}</Link></p>
    </form>
  );
}

export function UpdatePasswordForm({ lang }: { lang: Lang }) {
  const [state, action] = useActionState(updatePasswordAction, initial);
  const ar = lang === "ar";
  return (
    <form action={action} className="space-y-4">
      <Message state={state} lang={lang} />
      <Field id="password" type="password" autoComplete="new-password" label={ar ? "كلمة المرور الجديدة" : "New password"} invalid={state.field === "password"} describedBy="auth-message" />
      <Field id="confirm" type="password" autoComplete="new-password" label={ar ? "تأكيد كلمة المرور" : "Confirm password"} invalid={state.field === "confirm"} describedBy="auth-message" />
      <p className="text-[12.5px] text-ink-soft">{loc(AUTH_MESSAGES.weak_password, lang)}</p>
      <Submit>{ar ? "حفظ كلمة المرور" : "Save password"}</Submit>
      {state.ok && <p className="text-center text-[13.5px]"><Link href="/portal" className="font-semibold text-brand-ink hover:underline">{ar ? "الانتقال إلى البوابة" : "Continue to the portal"}</Link></p>}
    </form>
  );
}
