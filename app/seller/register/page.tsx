import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { registerSeller } from "../actions";

export const metadata = { title: "تسجيل بائع | QETAA" };
export const dynamic = "force-dynamic";

export default async function SellerRegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller/register");
  const { data: existing } = await supabase.from("seller_profiles").select("id").maybeSingle();
  if (existing) redirect("/seller");
  const { error } = await searchParams;

  return (
    <main className="seller-shell">
      <header className="seller-header"><Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link><Link href="/seller">بوابة البائعين</Link></header>
      <div className="seller-content seller-register-content">
        <section className="seller-panel">
          <span className="section-kicker">انضم إلى شبكة البائعين</span>
          <h1>تسجيل نشاط تجاري</h1>
          <p>أدخل بيانات نشاطك للتواصل والتحقق. سيبقى الحساب قيد المراجعة حتى تعتمد الإدارة الطلب.</p>
          {error && <p className="seller-feedback error" role="alert">{error === "invalid" ? "تحقق من الاسم ورقم الهاتف." : "تعذر حفظ الطلب. قد يكون لديك طلب سابق أو حدث خطأ؛ افتح بوابة البائعين للتحقق."}</p>}
          <form action={registerSeller} className="seller-form">
            <label>اسم المتجر أو النشاط<input name="display_name" required minLength={2} maxLength={100} placeholder="اسم النشاط التجاري" /></label>
            <div className="seller-form-grid">
              <label>الاسم القانوني (اختياري)<input name="legal_name" maxLength={160} placeholder="الاسم المسجل إن وجد" /></label>
              <label>المدينة<input name="city" required maxLength={100} defaultValue="عدن" /></label>
              <label>رقم التواصل<input name="contact_phone" required maxLength={24} dir="ltr" placeholder="+9677XXXXXXXX" /></label>
              <label>البريد للتواصل<input name="contact_email" type="email" maxLength={254} defaultValue={user.email ?? ""} /></label>
            </div>
            <button className="auth-submit" type="submit">إرسال طلب التسجيل</button>
          </form>
          <p className="seller-privacy-note">بيانات التواصل والاسم القانوني لا تظهر للزوار، وتُستخدم لمراجعة نشاط البائع والتواصل معه.</p>
        </section>
      </div>
    </main>
  );
}
