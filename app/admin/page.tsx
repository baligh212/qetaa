import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { reviewProduct, reviewSeller, toggleCategory, updateSourcingRequest } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "إدارة QETAA" };

type Props = { searchParams: Promise<{ notice?: string; error?: string }> };

const messages: Record<string, string> = {
  "seller-updated": "تم تحديث حالة البائع.",
  "product-updated": "تم تحديث حالة المنتج.",
  "request-updated": "تم تحديث حالة طلب التوفير.",
  "category-updated": "تم تحديث حالة القسم.",
};
const errors: Record<string, string> = {
  invalid: "البيانات المرسلة غير صحيحة.",
  save: "تعذر حفظ التغيير. تحقق من الصلاحيات وحاول مجدداً.",
  "seller-not-approved": "لا يمكن نشر المنتج قبل اعتماد البائع.",
};
const requestStatus: Record<string, string> = {
  submitted: "جديد", reviewing: "قيد المراجعة", quoted: "تم توفير عرض",
  accepted: "مقبول", unavailable: "غير متوفر", closed: "مغلق",
};

export default async function AdminPage({ searchParams }: Props) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/admin");
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) redirect("/account?notice=forbidden");

  const [{ notice, error }, sellersResult, productsResult, requestsResult, quotesResult, categoriesResult] = await Promise.all([
    searchParams,
    supabase.from("seller_profiles")
      .select("id,display_name,city,contact_phone,status,created_at")
      .eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
    supabase.from("products")
      .select("id,title_ar,sku,image_url,seller_id,created_at")
      .eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
    supabase.from("sourcing_requests")
      .select("id,part_name,part_number,description,scope,vehicle_make,vehicle_model,vehicle_year,vehicle_engine,phone_manufacturer,phone_model,city,status,created_at,category_id")
      .in("status", ["submitted", "reviewing", "quoted"]).order("created_at", { ascending: true }).limit(100),
    supabase.from("sourcing_quotes")
      .select("id,request_id,seller_id,product_id,amount,currency_code,quantity_available,notes,valid_until,status,created_at")
      .order("created_at", { ascending: false }).limit(100),
    supabase.from("categories")
      .select("id,name_ar,scope,is_active,sort_order").order("sort_order", { ascending: true }),
  ]);

  const sellerIds = (sellersResult.data ?? []).map((seller) => seller.id);
  const { data: privateDetails } = sellerIds.length
    ? await supabase.from("seller_private_details").select("seller_id,legal_name,contact_phone,contact_email").in("seller_id", sellerIds)
    : { data: [] };
  const privateBySeller = new Map((privateDetails ?? []).map((detail) => [detail.seller_id, detail]));

  const productSellerIds = [...new Set((productsResult.data ?? []).map((item) => item.seller_id).filter(Boolean))] as string[];
  const { data: productSellers } = productSellerIds.length
    ? await supabase.from("seller_profiles").select("id,display_name,status").in("id", productSellerIds)
    : { data: [] };
  const sellerById = new Map((productSellers ?? []).map((seller) => [seller.id, seller]));

  const requestIds = (requestsResult.data ?? []).map((request) => request.id);
  const { data: requestContacts } = requestIds.length
    ? await supabase.from("sourcing_request_contacts").select("request_id,contact_name,phone_e164,email").in("request_id", requestIds)
    : { data: [] };
  const contactByRequest = new Map((requestContacts ?? []).map((contact) => [contact.request_id, contact]));

  const { data: rawRequestAttachments } = requestIds.length
    ? await supabase.from("sourcing_request_attachments")
        .select("id,request_id,kind,storage_path,mime_type,created_at")
        .in("request_id", requestIds).order("created_at", { ascending: true })
    : { data: [] };
  const adminRequestAttachments = await Promise.all((rawRequestAttachments ?? []).map(async (attachment) => {
    const { data } = await supabase.storage.from("sourcing-attachments").createSignedUrl(attachment.storage_path, 3600);
    return { ...attachment, signedUrl: data?.signedUrl ?? null };
  }));
  const attachmentsByRequest = new Map<string, typeof adminRequestAttachments>(
    requestIds.map((id) => [id, adminRequestAttachments.filter((attachment) => attachment.request_id === id)])
  );

  const quoteSellerIds = [...new Set((quotesResult.data ?? []).map((quote) => quote.seller_id))];
  const quoteRequestIds = [...new Set((quotesResult.data ?? []).map((quote) => quote.request_id))];
  const quoteProductIds = [...new Set((quotesResult.data ?? []).map((quote) => quote.product_id).filter(Boolean))] as string[];
  const [{ data: quoteSellers }, { data: quoteRequests }, { data: quoteProducts }] = await Promise.all([
    quoteSellerIds.length ? supabase.from("seller_profiles").select("id,display_name").in("id", quoteSellerIds) : Promise.resolve({ data: [] }),
    quoteRequestIds.length ? supabase.from("sourcing_requests").select("id,part_name,part_number,city").in("id", quoteRequestIds) : Promise.resolve({ data: [] }),
    quoteProductIds.length ? supabase.from("products").select("id,title_ar").in("id", quoteProductIds) : Promise.resolve({ data: [] }),
  ]);
  const quoteSellerById = new Map((quoteSellers ?? []).map((seller) => [seller.id, seller]));
  const quoteRequestById = new Map((quoteRequests ?? []).map((request) => [request.id, request]));
  const quoteProductById = new Map((quoteProducts ?? []).map((product) => [product.id, product]));

  const pendingSellers = sellersResult.data?.length ?? 0;
  const pendingProducts = productsResult.data?.length ?? 0;
  const openRequests = requestsResult.data?.length ?? 0;
  const activeCategories = categoriesResult.data?.filter((category) => category.is_active).length ?? 0;

  return (
    <main className="seller-shell">
      <header className="seller-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <div className="seller-header-actions"><Link href="/account">حسابي</Link><Link href="/admin/operations">الطلبات والمخزون والأسعار</Link><span>إدارة المنصة</span></div>
      </header>
      <div className="seller-content admin-content">
        <section className="seller-welcome">
          <span className="section-kicker">مركز العمليات</span>
          <h1>إدارة منصة QETAA</h1>
          <p>إدارة البائعين والمنتجات وطلبات توفير القطع وأقسام الكتالوج.</p>
        </section>
        <section className="admin-stats" aria-label="ملخص المنصة">
          <article><strong>{pendingSellers}</strong><span>بائعون بانتظار الاعتماد</span></article>
          <article><strong>{pendingProducts}</strong><span>منتجات بانتظار المراجعة</span></article>
          <article><strong>{openRequests}</strong><span>طلبات توفير مفتوحة</span></article>
          <article><strong>{quotesResult.data?.length ?? 0}</strong><span>عروض أسعار مسجلة</span></article>
          <article><strong>{activeCategories}/{categoriesResult.data?.length ?? 0}</strong><span>أقسام نشطة</span></article>
        </section>
        {notice && messages[notice] && <p className="seller-feedback success" role="status">{messages[notice]}</p>}
        {error && errors[error] && <p className="seller-feedback error" role="alert">{errors[error]}</p>}

        <section className="seller-panel">
          <span className="section-kicker">طلبات التوريد</span>
          <h2>طلبات توفير قطع الغيار ({openRequests})</h2>
          {requestsResult.error ? <p className="seller-feedback error">تعذر تحميل طلبات التوفير. تحقق من سياسات صلاحيات المدير.</p> :
            !requestsResult.data?.length ? <p className="seller-empty">لا توجد طلبات توفير مفتوحة حالياً.</p> :
            <div className="seller-product-list">
              {requestsResult.data.map((request) => {
                const contact = contactByRequest.get(request.id);
                const fitment = request.scope === "automotive"
                  ? [request.vehicle_make, request.vehicle_model, request.vehicle_year, request.vehicle_engine].filter(Boolean).join(" · ")
                  : [request.phone_manufacturer, request.phone_model].filter(Boolean).join(" · ");
                return <article className="seller-product-row admin-review-row admin-request-row" key={request.id}>
                  <div className="admin-request-details">
                    <strong>{request.part_name}</strong>
                    <small>{({ automotive: "سيارات", phones: "هواتف", equipment: "معدات وآلات", engineering: "أجهزة وأدوات هندسية", surplus: "مستعمل وفائض" } as Record<string, string>)[request.scope] || "عام"} · {request.part_number || "بدون رقم قطعة"} · {request.city}</small>
                    {fitment && <small>{fitment}</small>}
                    {request.description && <small>{request.description}</small>}
                    <small>الحالة: {requestStatus[request.status] || request.status} · {new Date(request.created_at).toLocaleDateString("ar")}</small>
                    {contact && <small className="admin-private-contact">التواصل: {contact.contact_name || "عميل"} · <a href={`tel:${contact.phone_e164}`} dir="ltr">{contact.phone_e164}</a>{contact.email ? ` · ${contact.email}` : ""}</small>}
                    {(attachmentsByRequest.get(request.id) ?? []).map((attachment) => attachment.signedUrl && (
                      <div className="request-attachment-preview admin-request-attachment" key={attachment.id}>
                        {attachment.kind === "image" ? (
                          <a href={attachment.signedUrl} target="_blank" rel="noreferrer">
                            <img src={attachment.signedUrl} alt="صورة القطعة المرفقة" loading="lazy" />
                            <span>فتح صورة القطعة</span>
                          </a>
                        ) : (
                          <audio controls preload="none" src={attachment.signedUrl} aria-label="التسجيل الصوتي المرفق للطلب" />
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="seller-product-actions admin-request-actions">
                    {request.status === "submitted" && <form action={updateSourcingRequest}><input type="hidden" name="request_id" value={request.id}/><input type="hidden" name="status" value="reviewing"/><button className="seller-primary-link" type="submit">بدء المراجعة</button></form>}
                    {request.status !== "quoted" && <form action={updateSourcingRequest}><input type="hidden" name="request_id" value={request.id}/><input type="hidden" name="status" value="quoted"/><button className="seller-primary-link" type="submit">تم توفير عرض</button></form>}
                    <form action={updateSourcingRequest}><input type="hidden" name="request_id" value={request.id}/><input type="hidden" name="status" value="unavailable"/><button className="seller-archive" type="submit">غير متوفر</button></form>
                    <form action={updateSourcingRequest}><input type="hidden" name="request_id" value={request.id}/><input type="hidden" name="status" value="closed"/><button className="seller-archive" type="submit">إغلاق</button></form>
                  </div>
                </article>;
              })}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">عروض الأسعار</span>
          <h2>العروض المرتبطة بطلبات التوفير ({quotesResult.data?.length ?? 0})</h2>
          {quotesResult.error ? <p className="seller-feedback error">تعذر تحميل عروض الأسعار.</p> :
            !quotesResult.data?.length ? <p className="seller-empty">لا توجد عروض أسعار مسجلة حتى الآن.</p> :
            <div className="seller-product-list">
              {(quotesResult.data ?? []).map((quote) => {
                const seller = quoteSellerById.get(quote.seller_id);
                const request = quoteRequestById.get(quote.request_id);
                const product = quote.product_id ? quoteProductById.get(quote.product_id) : null;
                return <article className="seller-product-row admin-review-row" key={quote.id}>
                  <div className="admin-request-details">
                    <strong>{request?.part_name || "طلب غير متاح"}{request?.part_number ? ` · ${request.part_number}` : ""}</strong>
                    <small>البائع: {seller?.display_name || "غير معروف"} · المدينة: {request?.city || "—"}</small>
                    <small>السعر: {Number(quote.amount).toLocaleString("en-US")} {quote.currency_code} · الكمية المتاحة: {quote.quantity_available}</small>
                    {product && <small>المنتج المرتبط: {product.title_ar}</small>}
                    {quote.notes && <small>{quote.notes}</small>}
                    <small>الحالة: {quote.status === "quoted" ? "عرض مقدم" : quote.status} · {quote.valid_until ? `صالح حتى ${new Date(quote.valid_until).toLocaleDateString("ar")}` : "دون تاريخ انتهاء"}</small>
                    <small>{new Date(quote.created_at).toLocaleDateString("ar")}</small>
                  </div>
                </article>;
              })}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">إدارة الكتالوج</span>
          <h2>أقسام المنصة ({categoriesResult.data?.length ?? 0})</h2>
          {categoriesResult.error ? <p className="seller-feedback error">تعذر تحميل الأقسام.</p> :
            <div className="admin-category-grid">
              {(categoriesResult.data ?? []).map((category) => <article className="admin-category-row" key={category.id}>
                <div><strong>{category.name_ar}</strong><small>{({ automotive: "قطع السيارات", phones: "قطع الهواتف", equipment: "المعدات والآلات", engineering: "الأجهزة والأدوات الهندسية", surplus: "المستعمل والفائض", general: "عام" } as Record<string, string>)[category.scope] || "عام"} · ترتيب {category.sort_order}</small></div>
                <form action={toggleCategory}>
                  <input type="hidden" name="category_id" value={category.id}/>
                  <input type="hidden" name="is_active" value={String(!category.is_active)}/>
                  <button className={category.is_active ? "seller-archive" : "seller-primary-link"} type="submit">{category.is_active ? "تعطيل القسم" : "تفعيل القسم"}</button>
                </form>
              </article>)}
            </div>}
        </section>

        <section className="seller-panel">
          <span className="section-kicker">طلبات الانضمام</span>
          <h2>البائعون بانتظار الاعتماد ({pendingSellers})</h2>
          {sellersResult.error ? <p className="seller-feedback error">تعذر تحميل طلبات البائعين.</p> :
            !sellersResult.data?.length ? <p className="seller-empty">لا توجد طلبات بائعين معلّقة حالياً.</p> :
            <div className="seller-product-list">
              {sellersResult.data.map((seller) => {
                const details = privateBySeller.get(seller.id);
                return <article className="seller-product-row admin-review-row" key={seller.id}>
                  <div><strong>{seller.display_name}</strong><small>{seller.city} · {seller.contact_phone || details?.contact_phone || "لا يوجد هاتف"}</small>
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
          <h2>المنتجات بانتظار النشر ({pendingProducts})</h2>
          {productsResult.error ? <p className="seller-feedback error">تعذر تحميل المنتجات.</p> :
            !productsResult.data?.length ? <p className="seller-empty">لا توجد منتجات معلّقة للمراجعة.</p> :
            <div className="seller-product-list">
              {productsResult.data.map((product) => {
                const seller = product.seller_id ? sellerById.get(product.seller_id) : null;
                return <article className="seller-product-row admin-review-row" key={product.id}>
                  <div className="admin-product-review-details">{product.image_url && <a href={product.image_url} target="_blank" rel="noreferrer"><img className="admin-product-review-image" src={product.image_url} alt={`صورة ${product.title_ar}`} loading="lazy" /></a>}<strong>{product.title_ar}</strong><small>{product.sku || "بدون رقم قطعة"} · {seller?.display_name || "بائع غير معروف"}</small><small>{seller?.status === "approved" ? "البائع معتمد" : "البائع غير معتمد"}</small></div>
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
