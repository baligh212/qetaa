import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { submitCheckout } from "./actions";

export const metadata = { title: "إتمام الطلب | QETAA" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ product?: string; error?: string }> };

const messages: Record<string, string> = {
  invalid: "يرجى التحقق من بيانات الطلب والتوصيل.",
  stock: "الكمية المطلوبة غير متوفرة حالياً.",
  price: "لا يوجد سعر نشط لهذا المنتج بالعملة المختارة.",
  product: "هذا المنتج لم يعد متاحاً للطلب.",
  failed: "تعذر إنشاء الطلب. حاول مرة أخرى.",
};

export default async function CheckoutPage({ searchParams }: Props) {
  const { product, error: errorCode } = await searchParams;
  if (!product || !/^[0-9a-f-]{36}$/i.test(product)) redirect("/");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth?next=${encodeURIComponent(`/checkout?product=${product}`)}`);

  const [{ data: item }, { data: prices }, { data: stock }] = await Promise.all([
    supabase.from("products").select("id,title_ar,sku,categories(name_ar)").eq("id", product).eq("status", "active").eq("is_demo", false).maybeSingle(),
    supabase.from("product_prices").select("currency_code,amount").eq("product_id", product).eq("is_active", true).order("currency_code"),
    supabase.from("inventory_levels").select("quantity,reserved_quantity").eq("product_id", product).eq("location_code", "default").maybeSingle(),
  ]);

  const available = Math.max(0, (stock?.quantity ?? 0) - (stock?.reserved_quantity ?? 0));
  const currencies = (prices ?? []).filter((price) => ["YER", "USD", "SAR"].includes(price.currency_code));
  if (!item) return <main className="account-shell"><div className="account-content"><section className="account-card"><h1>المنتج غير متاح</h1><p>لم يعد هذا المنتج منشوراً في الكتالوج.</p><Link href="/">العودة للكتالوج ←</Link></section></div></main>;

  return (
    <main className="account-shell">
      <header className="account-header"><Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link><Link href="/account" className="account-signout">حسابي</Link></header>
      <div className="account-content">
        <section className="request-form-card">
          <span className="section-kicker">إتمام الشراء</span>
          <h1>طلب المنتج</h1>
          <div className="account-detail"><span>المنتج</span><strong>{item.title_ar}</strong></div>
          <div className="account-detail"><span>رقم القطعة</span><strong>{item.sku || "غير محدد"}</strong></div>
          <div className="account-detail"><span>المتوفر حالياً</span><strong>{available}</strong></div>
          {errorCode && messages[errorCode] && <p className="request-feedback error" role="alert">{messages[errorCode]}</p>}
          {!currencies.length ? <p className="request-feedback error">لا يمكن إتمام الطلب: لم يتم تحديد سعر فعلي لهذا المنتج.</p> :
            available < 1 ? <p className="request-feedback error">لا توجد كمية متاحة حالياً لهذا المنتج.</p> : (
            <form action={submitCheckout} className="sourcing-form">
              <input type="hidden" name="product_id" value={item.id} />
              <label>الكمية<input name="quantity" type="number" min="1" max={Math.min(available, 999)} defaultValue="1" required /></label>
              <label>العملة
                <select name="currency_code" required defaultValue={currencies.some((p) => p.currency_code === "YER") ? "YER" : currencies[0].currency_code}>
                  {currencies.map((price) => <option key={price.currency_code} value={price.currency_code}>{price.currency_code} — {Number(price.amount).toLocaleString("en-US")}</option>)}
                </select>
              </label>
              <div className="sourcing-form-grid">
                <label>الاسم الكامل<input name="full_name" required minLength={2} maxLength={120} /></label>
                <label>رقم الهاتف<input name="phone" required dir="ltr" maxLength={24} placeholder="+9677XXXXXXXX" /></label>
                <label>المدينة<input name="city" required defaultValue="عدن" maxLength={100} /></label>
              </div>
              <label>العنوان بالتفصيل<textarea name="address" required minLength={4} maxLength={500} rows={3} /></label>
              <label>ملاحظات إضافية<textarea name="customer_note" maxLength={1000} rows={2} /></label>
              <p className="request-form-intro">الدفع عند الاستلام حالياً. يتم تثبيت السعر والكمية والتحقق منهما داخل قاعدة البيانات عند إنشاء الطلب.</p>
              <button className="auth-submit" type="submit">تأكيد الطلب</button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
