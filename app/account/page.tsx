import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { signOut } from "./actions";
import { submitSourcingRequest } from "./request-actions";

export const metadata = { title: "حسابي" };
export const dynamic = "force-dynamic";

type AccountPageProps = { searchParams: Promise<{ request?: string }> };

const requestMessages: Record<string, string> = {
  submitted: "تم استلام طلبك بنجاح. سيظهر لاحقاً ضمن سجل طلباتك.",
  invalid: "تحقق من نوع القطعة واسمها ورقم هاتف صحيح قبل الإرسال.",
  error: "تعذر حفظ الطلب. حاول مرة أخرى بعد قليل.",
  "contact-error": "تم إنشاء الطلب، لكن تعذر حفظ بيانات التواصل. يرجى التواصل مع الدعم.",
};

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth?next=/account");

  const { request } = await searchParams;
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  const displayName =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : "مستخدم QETAA";

  return (
    <main className="account-shell">
      <header className="account-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <form action={signOut}><button className="account-signout" type="submit">تسجيل الخروج</button></form>
      </header>
      <div className="account-content">
        <section className="account-card">
          <span className="section-kicker">مساحة المستخدم</span>
          <h1>مرحباً، {displayName}</h1>
          <p>من هنا يمكنك متابعة حسابك وإرسال طلبات توفير قطع الغيار.</p>
          <div className="account-detail"><span>البريد الإلكتروني</span><strong dir="ltr">{user.email}</strong></div>
          <div className="account-detail"><span>حالة البريد</span><strong>{user.email_confirmed_at ? "مؤكد" : "بانتظار التأكيد"}</strong></div>
          <Link href="/" className="account-home">استكشاف المنصة ←</Link>
          <Link href="/seller" className="account-home">بوابة البائعين وإدارة النشاط ←</Link>
          {isAdmin && <Link href="/admin" className="account-home">لوحة إدارة المنصة ←</Link>}
        </section>

        <section className="request-form-card" id="request-form">
          <span className="section-kicker">خدمة طلب التوفير</span>
          <h2>اطلب القطعة التي تبحث عنها</h2>
          <p className="request-form-intro">أدخل مواصفات القطعة وبيانات التواصل. لا تُرسل معلومات الدفع في هذا النموذج.</p>
          {request && requestMessages[request] && (
            <p className={request === "submitted" ? "request-feedback success" : "request-feedback error"} role="status">
              {requestMessages[request]}
            </p>
          )}
          <form action={submitSourcingRequest} className="sourcing-form">
            <label>نوع القطعة
              <select name="scope" required defaultValue="automotive">
                <option value="automotive">قطع غيار سيارات</option>
                <option value="phones">قطع غيار هواتف</option>
              </select>
            </label>
            <label>اسم القطعة المطلوبة
              <input name="part_name" required minLength={2} maxLength={160} placeholder="مثال: شاشة أمامية أو فلتر زيت" />
            </label>
            <label>رقم القطعة (إن وجد)
              <input name="part_number" maxLength={100} placeholder="OEM / Part Number" dir="ltr" />
            </label>
            <div className="sourcing-form-grid">
              <label>الشركة / الماركة (للسيارات)
                <input name="vehicle_make" maxLength={80} placeholder="Toyota" />
              </label>
              <label>موديل السيارة
                <input name="vehicle_model" maxLength={80} placeholder="Corolla" />
              </label>
              <label>سنة الصنع
                <input name="vehicle_year" inputMode="numeric" maxLength={4} placeholder="2018" />
              </label>
              <label>شركة الهاتف
                <input name="phone_manufacturer" maxLength={80} placeholder="Samsung" />
              </label>
              <label>موديل الهاتف
                <input name="phone_model" maxLength={100} placeholder="Galaxy S..." />
              </label>
              <label>المدينة
                <input name="city" maxLength={100} defaultValue="عدن" />
              </label>
            </div>
            <label>تفاصيل إضافية
              <textarea name="description" maxLength={1200} rows={3} placeholder="اللون، الإصدار، المحرك، أو أي تفاصيل تساعد في تحديد القطعة..." />
            </label>
            <div className="sourcing-form-grid">
              <label>اسم للتواصل
                <input name="contact_name" maxLength={100} defaultValue={displayName} />
              </label>
              <label>رقم الهاتف
                <input name="phone_e164" required maxLength={24} dir="ltr" placeholder="+9677XXXXXXXX" />
              </label>
              <label>البريد الإلكتروني للتواصل (اختياري)
                <input name="contact_email" type="email" maxLength={254} defaultValue={user.email ?? ""} />
              </label>
            </div>
            <button className="auth-submit" type="submit">إرسال طلب التوفير</button>
          </form>
        </section>
      </div>
    </main>
  );
}
