import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { signOut } from "./actions";

export const metadata = { title: "حسابي" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/auth?next=/account");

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
      <section className="account-card">
        <span className="section-kicker">مساحة المستخدم</span>
        <h1>مرحباً، {displayName}</h1>
        <p>تم تسجيل الدخول بنجاح. هذا هو مركز حسابك الأولي في منصة QETAA.</p>
        <div className="account-detail"><span>البريد الإلكتروني</span><strong dir="ltr">{user.email}</strong></div>
        <div className="account-detail"><span>حالة البريد</span><strong>{user.email_confirmed_at ? "مؤكد" : "بانتظار التأكيد"}</strong></div>
        <Link href="/" className="account-home">استكشاف المنصة ←</Link>
      </section>
    </main>
  );
}
