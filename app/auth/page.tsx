"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/src/lib/supabase/client";

type Mode = "login" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (mode === "signup" && password.length < 12) {
      setError("استخدم كلمة مرور لا تقل عن 12 حرفًا عند إنشاء حساب جديد.");
      return;
    }
    setBusy(true);

    try {
      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const destination = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/account";
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace(destination);
          router.refresh();
        } else {
          setMessage("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد التسجيل قبل تسجيل الدخول.");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.replace(destination);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر إكمال العملية. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="brand auth-brand">
          <span className="brand-mark">Q</span><span className="brand-name">QETAA</span>
        </Link>
        <span className="section-kicker">حسابك في منصة قطع</span>
        <h1>{mode === "login" ? "مرحباً بعودتك" : "أنشئ حسابك"}</h1>
        <p className="auth-intro">سجّل الدخول لمتابعة طلباتك وإدارة حسابك في المنصة.</p>

        <div className="auth-tabs" role="tablist" aria-label="نوع العملية">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); setMessage(""); }}>تسجيل الدخول</button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>حساب جديد</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label>الاسم
              <input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={80} placeholder="الاسم الكامل" />
            </label>
          )}
          <label>البريد الإلكتروني
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="name@example.com" />
          </label>
          <label>كلمة المرور
            <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === "signup" ? 12 : 8} placeholder={mode === "signup" ? "12 حرفًا على الأقل" : "كلمة المرور"} />
          </label>
          {error && <p className="auth-alert error" role="alert">{error}</p>}
          {message && <p className="auth-alert success" role="status">{message}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "جارٍ التنفيذ..." : mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}</button>
        </form>
        <Link className="auth-back" href="/">العودة إلى الصفحة الرئيسية</Link>
        <small className="auth-footnote">باستخدامك المنصة، أنت توافق على شروط الاستخدام وسياسة الخصوصية عند نشرهما.</small>
      </section>
    </main>
  );
}
