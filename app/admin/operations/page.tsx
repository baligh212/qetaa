import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { saveInventoryLevel, saveProductPrice, updateOrderStatus } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "الطلبات والمخزون | QETAA" };

type Props = { searchParams: Promise<{ notice?: string; error?: string }> };
const statusLabels: Record<string, string> = {
  pending: "بانتظار التأكيد", confirmed: "مؤكد", processing: "قيد التجهيز",
  shipped: "تم الشحن", delivered: "تم التسليم", cancelled: "ملغي",
};
const noticeLabels: Record<string, string> = {
  "order-updated": "تم تحديث حالة الطلب.", "stock-updated": "تم تحديث كمية المخزون.",
  "price-updated": "تم حفظ السعر والعملة.",
};
const errorLabels: Record<string, string> = {
  invalid: "البيانات المدخلة غير صحيحة.", save: "تعذر حفظ التعديل. تحقق من الصلاحيات وحاول مجدداً.",
};

export default async function AdminOperationsPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/admin/operations");
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) redirect("/account?notice=forbidden");

  const [{ notice, error }, ordersResult, productsResult, stockResult, pricesResult] = await Promise.all([
    searchParams,
    supabase.from("orders").select("id,status,currency_code,subtotal,delivery_fee,total,shipping_address,customer_note,created_at").order("created_at", { ascending: false }).limit(1000),
    supabase.from("products").select("id,title_ar,sku,status").order("title_ar").limit(500),
    supabase.from("inventory_levels").select("id,product_id,location_code,quantity,reserved_quantity,updated_at").order("updated_at", { ascending: false }).limit(500),
    supabase.from("product_prices").select("id,product_id,currency_code,amount,is_active,created_at").order("created_at", { ascending: false }).limit(500),
  ]);

  const orderIds = (ordersResult.data ?? []).map((order) => order.id);
  const { data: orderItems } = orderIds.length
    ? await supabase.from("order_items").select("order_id,product_title_snapshot,part_number_snapshot,quantity,unit_price,line_total,currency_code").in("order_id", orderIds)
    : { data: [] };
  const itemsByOrder = new Map<string, typeof orderItems>(orderIds.map((id) => [id, (orderItems ?? []).filter((item) => item.order_id === id)]));
  const productById = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
  const stockByKey = new Map((stockResult.data ?? []).map((stock) => [`${stock.product_id}:${stock.location_code}`, stock]));
  const orderRows = ordersResult.data ?? [];
  const completedSales = new Map<string, number>();
  const orderStatusCounts = new Map<string, number>();
  for (const order of orderRows) {
    orderStatusCounts.set(order.status, (orderStatusCounts.get(order.status) ?? 0) + 1);
    if (order.status === "delivered") {
      completedSales.set(order.currency_code, (completedSales.get(order.currency_code) ?? 0) + Number(order.total));
    }
  }
  const topProducts = new Map<string, number>();
  for (const item of orderItems ?? []) {
    topProducts.set(item.product_title_snapshot, (topProducts.get(item.product_title_snapshot) ?? 0) + Number(item.quantity));
  }
  const topProductRows = [...topProducts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <main className="seller-shell">
      <header className="seller-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <div className="seller-header-actions"><Link href="/admin">لوحة الإدارة</Link><span>الطلبات والمخزون</span></div>
      </header>
      <div className="seller-content admin-content">
        <section className="seller-welcome">
          <span className="section-kicker">العمليات التجارية</span>
          <h1>الطلبات والمخزون والأسعار</h1>
          <p>متابعة الطلبات، وتحديث كميات المخزون، وإدارة سعر مستقل لكل عملة.</p>
        </section>
        {notice && noticeLabels[notice] && <p className="seller-feedback success" role="status">{noticeLabels[notice]}</p>}
        {error && errorLabels[error] && <p className="seller-feedback error" role="alert">{errorLabels[error]}</p>}

        <section className="admin-stats" aria-label="ملخص العمليات">
          <article><strong>{ordersResult.data?.length ?? 0}</strong><span>طلبات مسجلة</span></article>
          <article><strong>{productsResult.data?.length ?? 0}</strong><span>منتجات في النظام</span></article>
          <article><strong>{stockResult.data?.length ?? 0}</strong><span>سجلات مخزون</span></article>
          <article><strong>{pricesResult.data?.length ?? 0}</strong><span>أسعار حسب العملة</span></article>
        </section>

        <section className="seller-panel">
          <span className="section-kicker">تقارير الأداء</span><h2>ملخص المبيعات والطلبات</h2>
          <p className="seller-privacy-note">الأرقام التالية محسوبة من آخر {orderRows.length.toLocaleString("en-US")} طلب محمّل. تُعرض المبيعات المكتملة فقط بحسب العملة، دون دمج عملات مختلفة.</p>
          <div className="admin-report-grid">
            <div className="admin-report-card">
              <h3>المبيعات المكتملة</h3>
              {completedSales.size ? [...completedSales.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([currency, amount]) => (
                <div className="admin-report-row" key={currency}><span>{currency}</span><strong>{amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}</strong></div>
              )) : <p className="seller-empty">لا توجد طلبات مكتملة ضمن الفترة المحمّلة.</p>}
            </div>
            <div className="admin-report-card">
              <h3>حالات الطلبات</h3>
              {statusLabels && Object.entries(statusLabels).map(([status, label]) => (
                <div className="admin-report-row" key={status}><span>{label}</span><strong>{(orderStatusCounts.get(status) ?? 0).toLocaleString("en-US")}</strong></div>
              ))}
            </div>
            <div className="admin-report-card">
              <h3>المنتجات الأكثر طلباً</h3>
              {topProductRows.length ? topProductRows.map(([name, quantity]) => (
                <div className="admin-report-row" key={name}><span>{name}</span><strong>{quantity.toLocaleString("en-US")} قطعة</strong></div>
              )) : <p className="seller-empty">لا توجد تفاصيل مبيعات كافية بعد.</p>}
            </div>
          </div>
        </section>

        <section className="seller-panel">
          <span className="section-kicker">إدارة المبيعات</span><h2>الطلبات ({ordersResult.data?.length ?? 0})</h2>
          {ordersResult.error ? <p className="seller-feedback error">تعذر تحميل الطلبات.</p> :
            !ordersResult.data?.length ? <p className="seller-empty">لا توجد طلبات مسجلة حالياً.</p> :
            <div className="seller-product-list">
              {ordersResult.data.map((order) => {
                const items = itemsByOrder.get(order.id) ?? [];
                return <article className="seller-product-row admin-review-row" key={order.id}>
                  <div className="admin-request-details">
                    <strong>طلب #{order.id.slice(0, 8)}</strong>
                    <small>الإجمالي: {Number(order.total).toLocaleString("en-US")} {order.currency_code} · {new Date(order.created_at).toLocaleDateString("ar")}</small>
                    {items.map((item, index) => <small key={index}>{item.product_title_snapshot} × {item.quantity} · {Number(item.line_total).toLocaleString("en-US")} {item.currency_code}</small>)}
                    {order.customer_note && <small>ملاحظة العميل: {order.customer_note}</small>}
                    <small>الحالة: {statusLabels[order.status] || order.status}</small>
                  </div>
                  <form action={updateOrderStatus} className="admin-operation-form">
                    <input type="hidden" name="order_id" value={order.id}/>
                    <select name="status" defaultValue={order.status} aria-label="حالة الطلب">
                      {Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <button className="seller-primary-link" type="submit">حفظ الحالة</button>
                  </form>
                </article>;
              })}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">إدارة المخزون</span><h2>كميات المنتجات</h2>
          {!productsResult.data?.length ? <p className="seller-empty">لا توجد منتجات بعد. ستظهر المنتجات هنا بعد اعتمادها أو إضافتها.</p> :
            <div className="seller-product-list">
              {productsResult.data.map((product) => {
                const stock = stockByKey.get(`${product.id}:default`);
                return <article className="seller-product-row admin-review-row" key={product.id}>
                  <div className="admin-request-details"><strong>{product.title_ar}</strong><small>{product.sku || "بدون SKU"} · {product.status}</small>
                    <small>المتاح حالياً: {stock ? Math.max(0, stock.quantity - stock.reserved_quantity) : 0} · المحجوز: {stock?.reserved_quantity ?? 0}</small></div>
                  <form action={saveInventoryLevel} className="admin-operation-form">
                    <input type="hidden" name="product_id" value={product.id}/>
                    <input type="hidden" name="location_code" value="default"/>
                    <label>الكمية<input name="quantity" type="number" min="0" max="10000000" step="1" defaultValue={stock?.quantity ?? 0}/></label>
                    <button className="seller-primary-link" type="submit">تحديث المخزون</button>
                  </form>
                </article>;
              })}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">تسعير متعدد العملات</span><h2>أسعار المنتجات ({pricesResult.data?.length ?? 0})</h2>
          {pricesResult.error && <p className="seller-feedback error">تعذر تحميل الأسعار.</p>}
          {!pricesResult.data?.length ? <p className="seller-empty">لا توجد أسعار مسجلة بعد.</p> :
            <div className="seller-product-list">
              {pricesResult.data.map((price) => {
                const product = productById.get(price.product_id);
                return <article className="seller-product-row" key={price.id}>
                  <div><strong>{product?.title_ar || "منتج غير متاح"}</strong><small>{Number(price.amount).toLocaleString("en-US")} {price.currency_code} · {price.is_active ? "نشط" : "غير نشط"}</small></div>
                </article>;
              })}
            </div>}
          <form action={saveProductPrice} className="seller-form">
            <h3>إضافة أو تحديث سعر</h3>
            <label>المنتج<select name="product_id" required defaultValue="" disabled={!productsResult.data?.length}>
              <option value="" disabled>اختر المنتج</option>
              {(productsResult.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.title_ar}</option>)}
            </select></label>
            <div className="seller-form-grid">
              <label>العملة<select name="currency_code" defaultValue="YER"><option value="YER">ريال يمني YER</option><option value="USD">دولار أمريكي USD</option><option value="SAR">ريال سعودي SAR</option></select></label>
              <label>السعر<input name="amount" type="number" min="0.01" max="999999999" step="0.01" required placeholder="0.00"/></label>
            </div>
            <button className="auth-submit" type="submit" disabled={!productsResult.data?.length}>حفظ السعر</button>
          </form>
        </section>
      </div>
    </main>
  );
}
