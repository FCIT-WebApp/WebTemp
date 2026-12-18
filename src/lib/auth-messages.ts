import { L, type LText } from "@/lib/i18n";

/** Bilingual messages for codes returned by the auth server actions. */
export const AUTH_MESSAGES: Record<string, LText> = {
  invalid_input: L("Please check the highlighted field.", "يرجى مراجعة الحقل المحدد."),
  invalid_credentials: L("The e-mail or password is incorrect.", "البريد الإلكتروني أو كلمة المرور غير صحيحة."),
  inactive: L("This account is deactivated or not active yet. Please contact the faculty administration.", "هذا الحساب موقوف أو غير مفعّل بعد. يرجى التواصل مع إدارة الكلية."),
  not_configured: L("Sign-in is not available on this server: the authentication service (Supabase) is not configured.", "تسجيل الدخول غير متاح على هذا الخادم: خدمة المصادقة (Supabase) غير مهيأة."),
  weak_password: L("Use at least 10 characters with upper- and lower-case letters and a number.", "استخدم 10 أحرف على الأقل تتضمن حروفاً كبيرة وصغيرة ورقماً."),
  mismatch: L("The two passwords do not match.", "كلمتا المرور غير متطابقتين."),
  no_session: L("The reset link has expired. Request a new one.", "انتهت صلاحية رابط إعادة التعيين. اطلب رابطاً جديداً."),
  reset_sent: L("If an account exists for this e-mail, a reset link has been sent.", "إذا كان هناك حساب بهذا البريد، فقد أُرسل رابط إعادة التعيين."),
  password_updated: L("Your password has been updated.", "تم تحديث كلمة المرور."),
  rate_limited: L("Too many attempts. Please wait a minute and try again.", "محاولات كثيرة. يرجى الانتظار دقيقة ثم المحاولة مجدداً."),
  link: L("The sign-in link is invalid or has expired.", "رابط الدخول غير صالح أو منتهي الصلاحية."),
  session_expired: L("Your session has expired. Please sign in again.", "انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى."),
  signed_out: L("You have been signed out.", "تم تسجيل خروجك."),
  inactive_account: L("This account is deactivated. Please contact the faculty administration.", "هذا الحساب موقوف. يرجى التواصل مع إدارة الكلية."),
  unknown: L("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى."),
};
