import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { signOut } from "./actions";
import { acceptSourcingQuote, submitSourcingRequest } from "./request-actions";
import RequestMediaFields from "./request-media-fields";

export const metadata = { title: "حسابي" };
export const dynamic = "force-dynamic";

type AccountPageProps = { searchParams: Promise<{ request?: string; quote?: string }> };

const requestMessages: Record<string, string> = {
  submitted: "تم استلام طلبك بنجاح. سيظهر لاحقاً ضمن سجل طلباتك.",
  invalid: "تحقق من نوع القطعة واسمها ورقم هاتف صحيح قبل الإرسال.",
  error: "تعذر حفظ الطلب. حاول مرة أخرى بعد قليل.",
  "contact-error": "تم إنشاء الطلب، لكن تعذر حفظ بيانات التواصل. يرجى التواصل مع الدعم.",
  "attachment-invalid": "تعذر قبول المرفق. تحقق من نوع الملف وحجمه.",
  "attachment-error": "تم تسجيل الطلب، لكن تعذر رفع الصورة أو التسجيل الصوتي. يمكنك إعادة المحاولة في طلب جديد.",
};

const quoteMessages: Record<string, string> = { accepted: "تم قبول العرض وإغلاق بقية العروض على هذا الطلب.", unavailable: "انتهت صلاحية العرض أو لم يعد متاحاً.", invalid: "العرض غير موجود أو لا يخص حسابك.", error: "تعذر قبول العرض حالياً. حاول مرة أخرى." };

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth?next=/account");

  const { request, quote } = await searchParams;
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  const { data: customerOrders } = await supabase.from("orders")
    .select("id,status,total,currency_code,created_at")
    .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50);
  const orderIds = (customerOrders ?? []).map((order) => order.id);
  const { data: orderItems } = orderIds.length
    ? await supabase.from("order_items").select("id,order_id,product_title_snapshot,quantity,unit_price,line_total,currency_code").in("order_id", orderIds)
    : { data: [] };
  const itemsByOrder = new Map<string, typeof orderItems>(orderIds.map((id) => [id, (orderItems ?? []).filter((line) => line.order_id === id)]));
  const { data: customerRequests } = await supabase.from("sourcing_requests")
    .select("id,part_name,part_number,scope,city,status,created_at")
    .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(100);
  const requestIds = (customerRequests ?? []).map((item) => item.id);
  const { data: customerQuotes } = requestIds.length
    ? await supabase.from("sourcing_quotes")
        .select("id,request_id,amount,currency_code,quantity_available,notes,valid_until,status,created_at")
        .in("request_id", requestIds).order("created_at", { ascending: false })
    : { data: [] };
  const quotesByRequest = new Map<string, typeof customerQuotes>(requestIds.map((id) => [id, (customerQuotes ?? []).filter((quote) => quote.request_id === id)]));

  const { data: rawAttachments } = requestIds.length
    ? await supabase.from("sourcing_request_attachments")
        .select("id,request_id,kind,storage_path,mime_type,created_at")
        .in("request_id", requestIds).order("created_at", { ascending: true })
    : { data: [] };
  const customerAttachments = await Promise.all((rawAttachments ?? []).map(async (attachment) => {
    const { data } = await supabase.storage.from("sourcing-attachments").createSignedUrl(attachment.storage_path, 3600);
    return { ...attachment, signedUrl: data?.signedUrl ?? null };
  }));
  const attachmentsByRequest = new Map<string, typeof customerAttachments>(
    requestIds.map((id) => [id, customerAttachments.filter((attachment) => attachment.request_id === id)])
  );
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

        <section className="request-form-card" id="orders">
          <span className="section-kicker">مشترياتي</span>
          <h2>طلبات الشراء وحالتها</h2>
          {!customerOrders?.length ? <p className="seller-empty">لا توجد طلبات شراء حتى الآن.</p> : (
            <div className="seller-product-list">
              {customerOrders.map((order) => (
                <article className="seller-product-row admin-review-row" key={order.id}>
                  <div className="admin-request-details">
                    <strong>طلب #{order.id.slice(0, 8)}</strong>
                    <small>الحالة: {({ pending: "بانتظار التأكيد", confirmed: "تم التأكيد", processing: "قيد التجهيز", shipped: "تم الشحن", delivered: "تم التسليم", cancelled: "ملغي", refunded: "مسترد" } as Record<string, string>)[order.status] ?? order.status}</small>
                    <small>الإجمالي: {Number(order.total).toLocaleString("en-US")} {order.currency_code}</small>
                    <small>التاريخ: {new Date(order.created_at).toLocaleDateString("ar")}</small>
                    {(itemsByOrder.get(order.id) ?? []).map((line) => <small key={line.id}>{line.product_title_snapshot} · الكمية {line.quantity} · {Number(line.line_total).toLocaleString("en-US")} {line.currency_code}</small>)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="request-form-card">
          <span className="section-kicker">متابعة الطلبات</span>
          <h2>طلبات التوفير والعروض الواردة</h2>\n          {quote && quoteMessages[quote] && <p className={quote === "accepted" ? "request-feedback success" : "request-feedback error"} role="status">{quoteMessages[quote]}</p>}
          {!customerRequests?.length ? <p className="seller-empty">لم ترسل طلبات توفير بعد. استخدم النموذج لإرسال طلبك الأول.</p> : (
            <div className="seller-product-list">
              {customerRequests.map((item) => {
                const offers = quotesByRequest.get(item.id) ?? [];
                return <article className="seller-product-row admin-review-row" key={item.id}>
                  <div className="admin-request-details">
                    <strong>{item.part_name}</strong>
                    <small>{({ automotive: "قطع سيارات", phones: "قطع هواتف", equipment: "معدات وآلات", engineering: "أجهزة وأدوات هندسية", surplus: "مستعمل وفائض" } as Record<string, string>)[item.scope] || "قطع عامة"} · {item.part_number || "بدون رقم قطعة"} · {item.city}</small>
                    <small>حالة الطلب: {item.status === "submitted" ? "تم الاستلام" : item.status === "reviewing" ? "قيد المراجعة" : item.status === "quoted" ? "توجد عروض" : item.status === "unavailable" ? "غير متوفر" : item.status === "closed" ? "مغلق" : item.status}</small>
                    <small>تاريخ الإرسال: {new Date(item.created_at).toLocaleDateString("ar")}</small>
                    {(attachmentsByRequest.get(item.id) ?? []).map((attachment) => attachment.signedUrl && (
                      <div className="request-attachment-preview" key={attachment.id}>
                        {attachment.kind === "image" ? (
                          <a href={attachment.signedUrl} target="_blank" rel="noreferrer"><img src={attachment.signedUrl} alt="صورة القطعة المرفقة" loading="lazy" /><span>عرض صورة القطعة</span></a>
                        ) : (
                          <audio controls preload="none" src={attachment.signedUrl} aria-label="التسجيل الصوتي المرفق" />
                        )}
                      </div>
                    ))}
                    {offers.length > 0 ? (
                      <div className="customer-quote-list">
                        <strong>العروض المتاحة ({offers.length})</strong>
                        {offers.map((offer) => <div className="customer-quote-item" key={offer.id}>
                          <span>{Number(offer.amount).toLocaleString("en-US")} {offer.currency_code} · الكمية {offer.quantity_available}</span>
                          <small>الحالة: {offer.status === "quoted" ? "عرض مقدم" : offer.status}{offer.valid_until ? ` · صالح حتى ${new Date(offer.valid_until).toLocaleDateString("ar")}` : ""}</small>
                          {offer.notes && <small>{offer.notes}</small>}\n                          {offer.status === "quoted" && item.status !== "accepted" && item.status !== "closed" && <form action={acceptSourcingQuote}><input type="hidden" name="quote_id" value={offer.id}/><button className="seller-primary-link" type="submit">قبول هذا العرض</button></form>}
                        </div>)}
                      </div>
                    ) : <small>لم تصل عروض أسعار لهذا الطلب بعد.</small>}
                  </div>
                </article>;
              })}
            </div>
          )}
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
                <option value="equipment">قطع المعدات والآلات</option>
                <option value="engineering">الأجهزة والأدوات الهندسية</option>
                <option value="surplus">قطع مستعملة وفائضة</option>
              </select>
            </label>
            <label>اسم القطعة المطلوبة
              <input name="part_name" required minLength={2} maxLength={160} placeholder="مثال: شاشة أمامية أو فلتر زيت" />
            </label>
            <label>رقم القطعة (إن وجد)
              <input name="part_number" maxLength={100} placeholder="OEM / Part Number" dir="ltr" />
            </label>
            <div className="sourcing-form-grid">
              <label>الشركة / الماركة
                <input name="vehicle_make" maxLength={80} placeholder="Toyota" />
              </label>
              <label>الموديل / الطراز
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
            <RequestMediaFields />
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
