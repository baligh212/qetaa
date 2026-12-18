import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { createSellerProduct, archiveSellerProduct } from "./actions";
import { signOut } from "@/app/account/actions";

export const metadata = { title: "بوابة البائع | QETAA" };
export const dynamic = "force-dynamic";

type SellerPageProps = { searchParams: Promise<{ notice?: string; product?: string }> };

const notices: Record<string, string> = {
  submitted: "تم إرسال طلب التسجيل بنجاح. حسابك الآن بانتظار مراجعة الإدارة.",
  exists: "لديك طلب تسجيل بائع مسجل بالفعل.",
  "not-approved": "لا يمكن إضافة المنتجات قبل اعتماد حساب البائع.",
};
const productNotices: Record<string, string> = {
  submitted: "تم إرسال المنتج للمراجعة. سيظهر في الكتالوج بعد اعتماده.",
  archived: "تم أرشفة المنتج وإخفاؤه من الكتالوج العام.",
  invalid: "تحقق من بيانات المنتج والفئة المختارة.",
  error: "تعذر تنفيذ العملية. تحقق من البيانات وحاول مجدداً.",
};

export default async function SellerPage({ searchParams }: SellerPageProps) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth?next=/seller");
  const { notice, product } = await searchParams;

  const { data: seller } = await supabase
    .from("seller_profiles")
    .select("id,display_name,city,status,created_at")
    .maybeSingle();

  return (
    <main className="seller-shell">
      <header className="seller-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <div className="seller-header-actions"><Link href="/account">حسابي</Link><form action={signOut}><button type="submit">تسجيل الخروج</button></form></div>
      </header>
      <div className="seller-content">
        <section className="seller-welcome">
          <span className="section-kicker">مساحة الشركاء</span>
          <h1>بوابة البائعين</h1>
          <p>سجّل نشاطك التجاري، وتابع اعتماد الحساب، وأدر منتجاتك من مكان واحد.</p>
        </section>
        {notice && notices[notice] && <p className="seller-feedback success" role="status">{notices[notice]}</p>}
        {product && productNotices[product] && <p className={product === "submitted" || product === "archived" ? "seller-feedback success" : "seller-feedback error"} role="status">{productNotices[product]}</p>}

        {!seller ? (
          <section className="seller-panel">
            <span className="seller-status pending">لم تسجل كبائع بعد</span>
            <h2>ابدأ البيع على QETAA</h2>
            <p>قدّم بيانات متجرك للتدقيق. بعد مراجعة الإدارة واعتماد الحساب، ستتمكن من إضافة قطع الغيار وإرسالها للمراجعة قبل النشر.</p>
            <Link className="seller-primary-link" href="/seller/register">تسجيل نشاط كبائع ←</Link>
          </section>
        ) : (
          <>
            <section className="seller-panel seller-profile-panel">
              <div className="seller-profile-heading">
                <div><span className="section-kicker">ملف النشاط</span><h2>{seller.display_name}</h2><p>{seller.city}</p></div>
                <span className={seller.status === "approved" ? "seller-status approved" : seller.status === "rejected" ? "seller-status rejected" : seller.status === "suspended" ? "seller-status rejected" : "seller-status pending"}>
                  {seller.status === "approved" ? "حساب معتمد" : seller.status === "rejected" ? "يحتاج إلى مراجعة" : seller.status === "suspended" ? "الحساب موقوف" : "بانتظار المراجعة"}
                </span>
              </div>
              {seller.status === "pending_review" && <p>طلبك قيد المراجعة. ستتاح إدارة المنتجات بعد اعتماد الحساب.</p>}
              {seller.status === "rejected" && <p>لم تتم الموافقة على الطلب حالياً. يرجى التواصل مع إدارة المنصة لاستكمال البيانات.</p>}
              {seller.status === "suspended" && <p>تم تعليق حساب البائع. تواصل مع إدارة المنصة لمعرفة التفاصيل.</p>}
            </section>

            {seller.status === "approved" && (
              <>
                <section className="seller-panel" id="seller-products">
                  <span className="section-kicker">كتالوج النشاط</span><h2>إضافة منتج جديد</h2>
                  <p>كل منتج جديد يُرسل للمراجعة ولا يظهر للعامة إلا بعد اعتماده.</p>
                  <SellerProductForm action={createSellerProduct} supabase={supabase} />
                </section>
                <SellerProductList sellerId={seller.id} supabase={supabase} />
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

async function SellerProductForm({ action, supabase }: { action: (formData: FormData) => Promise<void>; supabase: Awaited<ReturnType<typeof createClient>> }) {
  const { data: categories } = await supabase.from("categories").select("id,name_ar,scope").eq("is_active", true).order("sort_order");
  return (
    <form action={action} className="seller-form">
      <label>اسم القطعة<input name="title_ar" required minLength={2} maxLength={160} placeholder="اسم قطعة الغيار" /></label>
      <div className="seller-form-grid">
        <label>القسم<select name="category_id" required defaultValue=""><option value="" disabled>اختر القسم</option>{(categories ?? []).map((category) => <option key={category.id} value={category.id}>{category.scope === "automotive" ? "سيارات — " : "هواتف — "}{category.name_ar}</option>)}</select></label>
        <label>الحالة<select name="condition" defaultValue="new"><option value="new">جديد</option><option value="used">مستعمل</option><option value="refurbished">مجدّد</option></select></label>
        <label>الماركة<input name="brand" maxLength={100} placeholder="الشركة أو الماركة" /></label>
        <label>رقم القطعة<input name="sku" maxLength={100} dir="ltr" placeholder="SKU / OEM" /></label>
      </div>
      <label>وصف المنتج<textarea name="description" rows={3} maxLength={1200} placeholder="تفاصيل التوافق والمواصفات..." /></label>
      <button className="auth-submit" type="submit" disabled={!categories?.length}>{categories?.length ? "إرسال للمراجعة" : "لا توجد فئات متاحة حالياً"}</button>
    </form>
  );
}

async function SellerProductList({ sellerId, supabase }: { sellerId: string; supabase: Awaited<ReturnType<typeof createClient>> }) {
  const { data: products } = await supabase.from("products").select("id,title_ar,sku,status,created_at").eq("seller_id", sellerId).order("created_at", { ascending: false }).limit(100);
  return (
    <section className="seller-panel">
      <span className="section-kicker">منتجات النشاط</span><h2>قائمة المنتجات</h2>
      {!products?.length ? <p className="seller-empty">لم تضف منتجات بعد. أضف أول منتج من النموذج أعلاه.</p> : (
        <div className="seller-product-list">
          {products.map((item) => <article className="seller-product-row" key={item.id}>
            <div><strong>{item.title_ar}</strong><small>{item.sku || "بدون رقم قطعة"} · {new Date(item.created_at).toLocaleDateString("ar")}</small></div>
            <div className="seller-product-actions"><span className="seller-status pending">{item.status === "active" ? "منشور" : item.status === "pending_review" ? "قيد المراجعة" : item.status === "rejected" ? "مرفوض" : item.status === "archived" ? "مؤرشف" : "مسودة"}</span>
              {["draft","rejected"].includes(item.status) && <form action={archiveSellerProduct}><input type="hidden" name="product_id" value={item.id} /><button type="submit" className="seller-archive">أرشفة</button></form>}
            </div>
          </article>)}
        </div>
      )}
    </section>
  );
}
