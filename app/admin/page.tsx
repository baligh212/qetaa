import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { reviewProduct, reviewSeller } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "إدارة QETAA" };

type Props = { searchParams: Promise<{ notice?: string; error?: string }> };

const messages: Record<string, string> = {
  "seller-updated": "تم تحديث حالة البائع.",
  "product-updated": "تم تحديث حالة المنتج.",
};
const errors: Record<string, string> = {
  invalid: "البيانات المرسلة غير صحيحة.",
  save: "تعذر حفظ التغيير. حاول مجدداً.",
  "seller-not-approved": "لا يمكن نشر المنتج قبل اعتماد البائع.",
};

export default async function AdminPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/admin");
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) redirect("/account?notice=forbidden");

  const [{ notice, error }, sellersResult, productsResult] = await Promise.all([
    searchParams,
    supabase.from("seller_profiles")
      .select("id,display_name,city,contact_phone,status,created_at")
      .eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
    supabase.from("products")
      .select("id,title_ar,sku,seller_id,created_at")
      .eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
  ]);

  const sellerIds = (sellersResult.data ?? []).map((seller) => seller.id);
  const { data: privateDetails } = sellerIds.length
    ? await supabase.from("seller_private_details")
        .select("seller_id,legal_name,contact_phone,contact_email").in("seller_id", sellerIds)
    : { data: [] };
  const privateBySeller = new Map((privateDetails ?? []).map((detail) => [detail.seller_id, detail]));

  const productSellerIds = [...new Set((productsResult.data ?? []).map((item) => item.seller_id).filter(Boolean))] as string[];
  const { data: productSellers } = productSellerIds.length
    ? await supabase.from("seller_profiles").select("id,display_name,status").in("id", productSellerIds)
    : { data: [] };
  const sellerById = new Map((productSellers ?? []).map((seller) => [seller.id, seller]));

  return (
    <main className="seller-shell">
      <header className="seller-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <div className="seller-header-actions"><Link href="/account">حسابي</Link><span>إدارة المنصة</span></div>
      </header>
      <div className="seller-content">
        <section className="seller-welcome">
          <span className="section-kicker">لوحة التحكم</span>
          <h1>إدارة منصة QETAA</h1>
          <p>مراجعة طلبات البائعين والمنتجات قبل ظهورها في الكتالوج.</p>
        </section>
        {notice && messages[notice] && <p className="seller-feedback success" role="status">{messages[notice]}</p>}
        {error && errors[error] && <p className="seller-feedback error" role="alert">{errors[error]}</p>}

        <section className="seller-panel">
          <span className="section-kicker">طلبات الانضمام</span>
          <h2>البائعون بانتظار الاعتماد ({sellersResult.data?.length ?? 0})</h2>
          {sellersResult.error ? <p className="seller-feedback error">تعذر تحميل طلبات البائعين.</p> :
            !sellersResult.data?.length ? <p className="seller-empty">لا توجد طلبات بائعين معلّقة حالياً.</p> :
            <div className="seller-product-list">
              {sellersResult.data.map((seller) => {
                const details = privateBySeller.get(seller.id);
                return <article className="seller-product-row admin-review-row" key={seller.id}>
                  <div>
                    <strong>{seller.display_name}</strong>
                    <small>{seller.city} · {seller.contact_phone || details?.contact_phone || "لا يوجد هاتف"}</small>
                    {details?.legal_name && <small>الاسم القانوني: {details.legal_name}</small>}
                    {details?.contact_email && <small dir="ltr">{details.contact_email}</small>}
                    <small>{new Date(seller.created_at).toLocaleDateString("ar")}</small>
                  </div>
                  <div className="seller-product-actions">
                    <form action={reviewSeller}><input type="hidden" name="seller_id" value={seller.id}/><input type="hidden" name="status" value="approved"/><button className="seller-primary-link" type="submit">اعتماد</button></form>
                    <form action={reviewSeller}><input type="hidden" name="seller_id" value={seller.id}/><input type="hidden" name="status" value="rejected"/><button className="seller-archive" type="submit">رفض</button></form>
                  </div>
                </article>;
              })}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">مراجعة الكتالوج</span>
          <h2>المنتجات بانتظار النشر ({productsResult.data?.length ?? 0})</h2>
          {productsResult.error ? <p className="seller-feedback error">تعذر تحميل المنتجات.</p> :
            !productsResult.data?.length ? <p className="seller-empty">لا توجد منتجات معلّقة للمراجعة.</p> :
            <div className="seller-product-list">
              {productsResult.data.map((product) => {
                const seller = product.seller_id ? sellerById.get(product.seller_id) : null;
                return <article className="seller-product-row admin-review-row" key={product.id}>
                  <div>
                    <strong>{product.title_ar}</strong>
                    <small>{product.sku || "بدون رقم قطعة"} · {seller?.display_name || "بائع غير معروف"}</small>
                    <small>{seller?.status === "approved" ? "البائع معتمد" : "البائع غير معتمد"}</small>
                  </div>
                  <div className="seller-product-actions">
                    <form action={reviewProduct}><input type="hidden" name="product_id" value={product.id}/><input type="hidden" name="status" value="active"/><button className="seller-primary-link" type="submit" disabled={seller?.status !== "approved"}>نشر</button></form>
                    <form action={reviewProduct}><input type="hidden" name="product_id" value={product.id}/><input type="hidden" name="status" value="rejected"/><button className="seller-archive" type="submit">رفض</button></form>
                  </div>
                </article>;
              })}
            </div>}
        </section>
      </div>
    </main>
  );
}
