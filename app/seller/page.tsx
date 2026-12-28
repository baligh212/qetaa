import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { createSellerProduct, archiveSellerProduct, createSourcingQuote, updateSellerOrderStatus } from "./actions";
import { signOut } from "@/app/account/actions";

export const metadata = { title: "بوابة البائع | QETAA" };
export const dynamic = "force-dynamic";

type SellerPageProps = { searchParams: Promise<{ notice?: string; product?: string; quote?: string; order?: string }> };

const notices: Record<string, string> = {
  submitted: "تم إرسال طلب التسجيل بنجاح. حسابك الآن بانتظار مراجعة الإدارة.",
  exists: "لديك طلب تسجيل بائع مسجل بالفعل.",
  "not-approved": "لا يمكن إضافة المنتجات أو العروض قبل اعتماد حساب البائع.",
};
const productNotices: Record<string, string> = {
  submitted: "تم إرسال المنتج للمراجعة. سيظهر في الكتالوج بعد اعتماده.",
  "submitted-image-error": "تم إرسال المنتج للمراجعة، لكن تعذر رفع الصورة. يمكنك إرسال الصورة للإدارة لاحقاً عند التواصل معها.",
  archived: "تم أرشفة المنتج وإخفاؤه من الكتالوج العام.",
  invalid: "تحقق من بيانات المنتج والفئة المختارة.",
  error: "تعذر تنفيذ العملية. تحقق من البيانات وحاول مجدداً.",
};

export default async function SellerPage({ searchParams }: SellerPageProps) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth?next=/seller");
  const { notice, product, quote, order } = await searchParams;

  const { data: seller } = await supabase
    .from("seller_profiles")
    .select("id,display_name,city,status,created_at")
    .maybeSingle();

  const [{ data: sourcingRequests }, { data: sourcingQuotes }] = seller?.status === "approved"
    ? await Promise.all([
        supabase.from("sourcing_requests")
          .select("id,part_name,part_number,scope,city,status,vehicle_make,vehicle_model,phone_manufacturer,phone_model")
          .in("status", ["submitted", "reviewing", "quoted"]).order("created_at", { ascending: false }).limit(100),
        supabase.from("sourcing_quotes")
          .select("id,request_id,amount,currency_code,quantity_available,notes,valid_until,status,created_at")
          .eq("seller_id", seller.id).order("created_at", { ascending: false }).limit(100),
      ])
    : [{ data: [] }, { data: [] }];
  const sourcingRequestById = new Map((sourcingRequests ?? []).map((request) => [request.id, request]));

  const sourcingRequestIds = (sourcingRequests ?? []).map((request) => request.id);
  const { data: rawRequestAttachments } = sourcingRequestIds.length
    ? await supabase.from("sourcing_request_attachments")
        .select("id,request_id,kind,storage_path,mime_type,created_at")
        .in("request_id", sourcingRequestIds).order("created_at", { ascending: true })
    : { data: [] };
  const requestAttachments = await Promise.all((rawRequestAttachments ?? []).map(async (attachment) => {
    const { data } = await supabase.storage.from("sourcing-attachments").createSignedUrl(attachment.storage_path, 3600);
    return { ...attachment, signedUrl: data?.signedUrl ?? null };
  }));
  const requestAttachmentsById = new Map<string, typeof requestAttachments>(
    sourcingRequestIds.map((id) => [id, requestAttachments.filter((attachment) => attachment.request_id === id)])
  );

  const { data: sellerOrders } = seller?.status === "approved"
    ? await supabase.from("orders")
        .select("id,status,total,currency_code,shipping_address,customer_note,created_at")
        .order("created_at", { ascending: false }).limit(100)
    : { data: [] };
  const sellerOrderIds = (sellerOrders ?? []).map((item) => item.id);
  const { data: sellerOrderItems } = sellerOrderIds.length
    ? await supabase.from("order_items")
        .select("order_id,product_title_snapshot,quantity,line_total,currency_code")
        .in("order_id", sellerOrderIds)
    : { data: [] };
  const sellerItemsByOrder = new Map<string, typeof sellerOrderItems>(
    sellerOrderIds.map((id) => [id, (sellerOrderItems ?? []).filter((line) => line.order_id === id)])
  );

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
        {quote && <p className={quote === "submitted" ? "seller-feedback success" : "seller-feedback error"} role="status">{quote === "submitted" ? "تم إرسال عرض السعر بنجاح." : quote === "unavailable" ? "الطلب لم يعد متاحاً لاستقبال العروض." : quote === "invalid" ? "تحقق من السعر والعملة والكمية وتاريخ الصلاحية." : "تعذر إرسال عرض السعر. تحقق من البيانات وحاول مجدداً."}</p>}
        {order && <p className={order === "updated" ? "seller-feedback success" : "seller-feedback error"} role="status">{order === "updated" ? "تم تحديث حالة الطلب." : order === "transition" ? "لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية." : order === "forbidden" ? "هذا الطلب لا يتبع متجرك أو لا يمكن الوصول إليه." : order === "invalid" ? "بيانات تحديث الطلب غير صحيحة." : "تعذر تحديث الطلب. حاول مرة أخرى."}</p>}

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
                <section className="seller-panel" id="seller-orders">
                  <span className="section-kicker">تنفيذ المبيعات</span><h2>طلبات متجرك ({sellerOrders?.length ?? 0})</h2>
                  <p>تظهر هنا الطلبات التي تحتوي على منتجات متجرك فقط. يمكنك تحديث مراحل التجهيز والشحن والتسليم بالتتابع.</p>
                  {!sellerOrders?.length ? <p className="seller-empty">لا توجد طلبات مرتبطة بمنتجات متجرك حالياً.</p> : (
                    <div className="seller-product-list">
                      {sellerOrders.map((item) => {
                        const address = item.shipping_address as { full_name?: string; phone?: string; city?: string; address?: string } | null;
                        const allowedNext: Record<string, string> = { pending: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered" };
                        const next = allowedNext[item.status];
                        return <article className="seller-product-row admin-review-row" key={item.id}>
                          <div className="admin-request-details">
                            <strong>طلب #{item.id.slice(0, 8)}</strong>
                            <small>الحالة: {({ pending: "بانتظار التأكيد", confirmed: "مؤكد", processing: "قيد التجهيز", shipped: "تم الشحن", delivered: "تم التسليم", cancelled: "ملغي" } as Record<string,string>)[item.status] ?? item.status}</small>
                            <small>الإجمالي: {Number(item.total).toLocaleString("en-US")} {item.currency_code} · {new Date(item.created_at).toLocaleDateString("ar")}</small>
                            {(sellerItemsByOrder.get(item.id) ?? []).map((line,index) => <small key={index}>{line.product_title_snapshot} × {line.quantity} · {Number(line.line_total).toLocaleString("en-US")} {line.currency_code}</small>)}
                            {address && <small>المستلم: {address.full_name || "—"} · {address.city || "—"} · {address.address || "—"}</small>}
                            {address?.phone && <small>الهاتف: <a href={`tel:${address.phone}`} dir="ltr">{address.phone}</a></small>}
                            {item.customer_note && <small>ملاحظة العميل: {item.customer_note}</small>}
                          </div>
                          {next && <form action={updateSellerOrderStatus} className="admin-operation-form">
                            <input type="hidden" name="order_id" value={item.id}/>
                            <input type="hidden" name="status" value={next}/>
                            <button className="seller-primary-link" type="submit">{({ confirmed: "تأكيد الطلب", processing: "بدء التجهيز", shipped: "تسجيل الشحن", delivered: "تأكيد التسليم" } as Record<string,string>)[next]}</button>
                          </form>}
                        </article>;
                      })}
                    </div>
                  )}
                </section>
                <SellerSourcingRequestList requests={sourcingRequests ?? []} attachmentsByRequest={requestAttachmentsById} />
                <section className="seller-panel" id="seller-quotes">
                  <span className="section-kicker">عروض الأسعار</span><h2>إرسال عرض لطلب توفير</h2>
                  <p>اختر طلباً مفتوحاً وحدد السعر والعملة والكمية المتاحة. سيظهر عرضك لصاحب الطلب.</p>
                  <SellerQuoteForm action={createSourcingQuote} requests={sourcingRequests ?? []} />
                </section>
                <SellerQuoteList quotes={sourcingQuotes ?? []} requestById={sourcingRequestById} />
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
        <label>القسم<select name="category_id" required defaultValue=""><option value="" disabled>اختر القسم</option>{(categories ?? []).map((category) => <option key={category.id} value={category.id}>{({ automotive: "سيارات", phones: "هواتف", equipment: "معدات وآلات", engineering: "أجهزة وأدوات هندسية", surplus: "مستعمل وفائض", general: "عام" } as Record<string, string>)[category.scope] || "عام"} — {category.name_ar}</option>)}</select></label>
        <label>الحالة<select name="condition" defaultValue="new"><option value="new">جديد</option><option value="used">مستعمل</option><option value="refurbished">مجدّد</option></select></label>
        <label>الماركة<input name="brand" maxLength={100} placeholder="الشركة أو الماركة" /></label>
        <label>رقم SKU<input name="sku" maxLength={100} dir="ltr" placeholder="رقم داخلي للمتجر" /></label>
        <label>رقم القطعة المرجعي<input name="part_number" maxLength={120} dir="ltr" placeholder="OEM / Part Number" /></label>
        <label>نوع الرقم<select name="number_type" defaultValue="oem"><option value="oem">OEM</option><option value="manufacturer">الشركة المصنعة</option><option value="aftermarket">بديل تجاري</option><option value="cross_reference">رقم بديل مرجعي</option></select></label>
      </div>
      <div className="seller-form-grid">
        <label>الشركة المصنعة للمركبة<input name="vehicle_make" maxLength={100} placeholder="للقطع الخاصة بالسيارات" /></label>
        <label>طراز المركبة<input name="vehicle_model" maxLength={100} placeholder="الموديل" /></label>
        <label>سنة بداية التوافق<input name="year_start" type="number" min="1900" max="2200" step="1" placeholder="اختياري" /></label>
        <label>سنة نهاية التوافق<input name="year_end" type="number" min="1900" max="2200" step="1" placeholder="اختياري" /></label>
        <label>شركة الهاتف<input name="phone_manufacturer" maxLength={100} placeholder="للقطع الخاصة بالهواتف" /></label>
        <label>طراز الهاتف<input name="phone_model" maxLength={100} placeholder="الموديل" /></label>
      </div>
      <div className="seller-form-grid">
        <label>السعر بالريال اليمني YER<input name="price_yer" type="number" min="0.01" max="999999999" step="0.01" placeholder="اختياري" /></label>
        <label>السعر بالدولار USD<input name="price_usd" type="number" min="0.01" max="999999999" step="0.01" placeholder="اختياري" /></label>
        <label>السعر بالريال السعودي SAR<input name="price_sar" type="number" min="0.01" max="999999999" step="0.01" placeholder="اختياري" /></label>
        <label>الكمية المتوفرة<input name="quantity" type="number" min="0" max="1000000" step="1" defaultValue="0" /></label>
      </div>
      <label>وصف المنتج<textarea name="description" rows={3} maxLength={1200} placeholder="تفاصيل التوافق والمواصفات..." /></label>
      <label className="seller-product-photo-field">
        صورة القطعة (اختياري)
        <input name="product_image" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
        <small>التقط صورة بالكاميرا أو اختر صورة من الجهاز. JPG أو PNG أو WebP، حتى 4 MB.</small>
      </label>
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


async function SellerSourcingRequestList({ requests, attachmentsByRequest }: {
  requests: Array<{ id: string; part_name: string; part_number: string | null; scope: string; city: string; status: string; vehicle_make: string | null; vehicle_model: string | null; phone_manufacturer: string | null; phone_model: string | null }>;
  attachmentsByRequest: Map<string, Array<{ id: string; kind: string; signedUrl: string | null }>>;
}) {
  return (
    <section className="seller-panel">
      <span className="section-kicker">طلبات العملاء</span>
      <h2>تفاصيل القطع والمرفقات</h2>
      {!requests.length ? <p className="seller-empty">لا توجد طلبات توفير مفتوحة حالياً.</p> : (
        <div className="seller-product-list">
          {requests.map((request) => (
            <article className="seller-product-row" key={request.id}>
              <div>
                <strong>{request.part_name}</strong>
                <small>{({ automotive: "سيارات", phones: "هواتف", equipment: "معدات وآلات", engineering: "أجهزة هندسية", surplus: "مستعمل وفائض" } as Record<string,string>)[request.scope] || "قطع غيار"} · {request.city}{request.part_number ? ` · ${request.part_number}` : ""}</small>
                {(request.vehicle_make || request.vehicle_model) && <small>المركبة: {[request.vehicle_make, request.vehicle_model].filter(Boolean).join(" ")}</small>}
                {(request.phone_manufacturer || request.phone_model) && <small>الهاتف: {[request.phone_manufacturer, request.phone_model].filter(Boolean).join(" ")}</small>}
                {(attachmentsByRequest.get(request.id) ?? []).map((attachment) => attachment.signedUrl && (
                  <div className="request-attachment-preview" key={attachment.id}>
                    {attachment.kind === "image" ? (
                      <a href={attachment.signedUrl} target="_blank" rel="noreferrer"><img src={attachment.signedUrl} alt="صورة القطعة المطلوبة" loading="lazy" /><span>فتح صورة القطعة</span></a>
                    ) : (
                      <audio controls preload="none" src={attachment.signedUrl} aria-label="تسجيل العميل الصوتي" />
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}


async function SellerQuoteForm({ action, requests }: {
  action: (formData: FormData) => Promise<void>;
  requests: Array<{ id: string; part_name: string; part_number: string | null; scope: string; city: string; status: string }>;
}) {
  return (
    <form action={action} className="seller-form">
      <label>طلب توفير<select name="request_id" required defaultValue="">
        <option value="" disabled>اختر طلباً مفتوحاً</option>
        {requests.map((request) => <option key={request.id} value={request.id}>
          {request.part_name} · {({ automotive: "سيارات", phones: "هواتف", equipment: "معدات وآلات", engineering: "أجهزة هندسية", surplus: "مستعمل وفائض" } as Record<string, string>)[request.scope] || "قطع غيار"} · {request.city}{request.part_number ? ` · ${request.part_number}` : ""}
        </option>)}
      </select></label>
      <div className="seller-form-grid">
        <label>السعر<input name="amount" type="number" min="0.01" max="999999999" step="0.01" required placeholder="0.00" /></label>
        <label>العملة<select name="currency_code" defaultValue="YER"><option value="YER">ريال يمني YER</option><option value="USD">دولار أمريكي USD</option><option value="SAR">ريال سعودي SAR</option></select></label>
        <label>الكمية المتاحة<input name="quantity_available" type="number" min="1" max="100000" step="1" required defaultValue="1" /></label>
        <label>صالح حتى<input name="valid_until" type="date" min={new Date().toISOString().slice(0, 10)} /></label>
      </div>
      <label>ملاحظات العرض<textarea name="notes" rows={3} maxLength={800} placeholder="حالة القطعة، الضمان، مدة التوريد..." /></label>
      <button className="auth-submit" type="submit" disabled={!requests.length}>{requests.length ? "إرسال عرض السعر" : "لا توجد طلبات مفتوحة حالياً"}</button>
    </form>
  );
}

async function SellerQuoteList({ quotes, requestById }: {
  quotes: Array<{ id: string; request_id: string; amount: number; currency_code: string; quantity_available: number; notes: string | null; valid_until: string | null; status: string; created_at: string }>;
  requestById: Map<string, { part_name: string; part_number: string | null }>;
}) {
  return (
    <section className="seller-panel">
      <span className="section-kicker">متابعة العروض</span><h2>العروض التي أرسلتها</h2>
      {!quotes.length ? <p className="seller-empty">لم ترسل عروض أسعار بعد.</p> : (
        <div className="seller-product-list">
          {quotes.map((quote) => {
            const request = requestById.get(quote.request_id);
            return <article className="seller-product-row" key={quote.id}>
              <div><strong>{request?.part_name || "طلب توفير"}</strong>
                <small>{Number(quote.amount).toLocaleString("en-US")} {quote.currency_code} · الكمية {quote.quantity_available}</small>
                <small>الحالة: {quote.status === "quoted" ? "مقدم" : quote.status}{quote.valid_until ? ` · صالح حتى ${new Date(quote.valid_until).toLocaleDateString("ar")}` : ""}</small>
                {quote.notes && <small>{quote.notes}</small>}
              </div>
            </article>;
          })}
        </div>
      )}
    </section>
  );
}
