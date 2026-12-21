import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("title_ar").eq("id", id).eq("status", "active").maybeSingle();
  return { title: data?.title_ar ? `${data.title_ar} | QETAA` : "تفاصيل المنتج | QETAA" };
}

export const dynamic = "force-dynamic";

const money = (amount: number, currency: string) =>
  `${Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency}`;

export default async function ProductDetailsPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: product } = await supabase.from("products")
    .select("id,title_ar,title_en,description,brand,sku,condition,image_url,is_demo,seller_id,categories(name_ar,scope)")
    .eq("id", id).eq("status", "active").maybeSingle();
  if (!product) notFound();

  const [{ data: prices }, { data: stock }, { data: partNumbers }, { data: fitments }, { data: compatibilities }, { data: seller }] = await Promise.all([
    supabase.from("product_prices").select("currency_code,amount").eq("product_id", id).eq("is_active", true).order("currency_code"),
    supabase.from("inventory_levels").select("quantity,reserved_quantity").eq("product_id", id).eq("location_code", "default").maybeSingle(),
    supabase.from("product_part_numbers").select("part_number,number_type").eq("product_id", id).order("part_number"),
    supabase.from("vehicle_fitments").select("make,model,year_start,year_end,engine_code,trim,notes").eq("product_id", id).order("make"),
    supabase.from("phone_compatibilities").select("manufacturer,model,variant,notes").eq("product_id", id).order("manufacturer"),
    product.seller_id ? supabase.from("seller_profiles").select("display_name,city,status").eq("id", product.seller_id).eq("status", "approved").maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const category = Array.isArray(product.categories) ? product.categories[0] : product.categories;
  const categoryScope = category?.scope ?? "phones";
  const categoryTitle = ({ automotive: "قطع غيار السيارات", phones: "قطع غيار الهواتف", equipment: "قطع المعدات والآلات", engineering: "الأجهزة والأدوات الهندسية", surplus: "قطع مستعملة وفائضة" } as Record<string, string>)[categoryScope] ?? "قطع غيار";
  const isCar = categoryScope === "automotive";
  const isPhone = categoryScope === "phones";
  const available = Math.max(0, (stock?.quantity ?? 0) - (stock?.reserved_quantity ?? 0));
  const condition = product.condition === "used" ? "مستعمل" : product.condition === "refurbished" ? "مجدد" : "جديد";

  return (
    <main className="product-detail-shell">
      <header className="account-header product-detail-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <nav className="product-detail-nav"><Link href="/">الرئيسية</Link><Link href="/account">حسابي</Link><Link href="/seller">بوابة البائع</Link></nav>
      </header>
      <div className="product-detail-content">
        <div className="product-detail-breadcrumb"><Link href="/">الرئيسية</Link><span>←</span><span>{category?.name_ar ?? "قطع غيار"}</span></div>
        <section className="product-detail-card">
          <div className={`product-detail-visual ${categoryScope}`}>
            {product.image_url ? <img src={product.image_url} alt={product.title_ar} /> : <span>{isCar ? "⚙️" : isPhone ? "📱" : categoryScope === "equipment" ? "🏭" : categoryScope === "engineering" ? "📐" : "♻️"}</span>}
            <small>{categoryTitle}</small>
            {product.is_demo && <span className="demo-product-badge">بيانات تجريبية — قابلة للتعديل</span>}
          </div>
          <div className="product-detail-main">
            <span className="section-kicker">{categoryTitle}</span>
            <h1>{product.title_ar}</h1>
            {product.title_en && <p className="product-detail-english" dir="ltr">{product.title_en}</p>}
            <p className="product-detail-description">{product.description || "لم يضف البائع وصفاً تفصيلياً لهذا المنتج."}</p>
            <div className="product-detail-facts">
              <div><span>الماركة</span><strong>{product.brand || "غير محددة"}</strong></div>
              <div><span>رقم SKU</span><strong dir="ltr">{product.sku || "غير محدد"}</strong></div>
              <div><span>الحالة</span><strong>{condition}</strong></div>
              <div><span>المتوفر</span><strong>{available > 0 ? `${available} قطعة` : "غير متوفر حالياً"}</strong></div>
            </div>
            <div className="product-detail-prices">
              <h2>الأسعار حسب العملة</h2>
              {prices?.length ? prices.map((price) => <div className="product-price-row" key={price.currency_code}><span>{price.currency_code}</span><strong>{money(price.amount, price.currency_code)}</strong></div>) : <p>لم يحدد سعر لهذا المنتج بعد. يمكنك طلب توفيره.</p>}
            </div>
            {product.is_demo ? (
              <p className="product-detail-note" role="status">هذا المنتج تجريبي للعرض فقط، ولا يمكن طلبه حتى استبداله بمنتج حقيقي.</p>
            ) : (
              <div className="product-detail-actions">
                {available > 0 && prices?.length ? <Link className="product-buy-button" href={`/checkout?product=${product.id}`}>اطلب المنتج الآن</Link> : <Link className="product-buy-button" href="/auth?next=/account#request-form">اطلب توفير القطعة</Link>}
                <Link className="product-secondary-button" href="/">العودة للكتالوج</Link>
              </div>
            )}
            <p className="product-detail-note">الدفع عند الاستلام. تأكد من توافق القطعة مع مركبتك أو جهازك قبل إتمام الطلب.</p>
          </div>
        </section>

        <div className="product-detail-lower">
          <section className="product-detail-panel">
            <h2>أرقام القطعة المرجعية</h2>
            {partNumbers?.length ? <ul>{partNumbers.map((number, index) => <li key={index}><span dir="ltr">{number.part_number}</span><small>{number.number_type === "oem" ? "رقم OEM" : number.number_type === "manufacturer" ? "رقم الشركة المصنعة" : number.number_type === "aftermarket" ? "بديل تجاري" : "رقم مرجعي بديل"}</small></li>)}</ul> : <p>لم تتم إضافة أرقام مرجعية لهذا المنتج.</p>}
          </section>
          <section className="product-detail-panel">
            <h2>{isCar ? "توافق المركبات" : isPhone ? "توافق الأجهزة" : "معلومات التوافق"}</h2>
            {isCar ? (fitments?.length ? <ul>{fitments.map((fitment, index) => <li key={index}><strong>{fitment.make} {fitment.model}</strong><small>{fitment.year_start ?? "—"} – {fitment.year_end ?? "—"}{fitment.engine_code ? ` · المحرك ${fitment.engine_code}` : ""}{fitment.trim ? ` · ${fitment.trim}` : ""}</small>{fitment.notes && <small>{fitment.notes}</small>}</li>)}</ul> : <p>لم يضف البائع بيانات توافق مؤكدة. لا تعتمد على اسم المنتج وحده للتحقق من الملاءمة.</p>) : isPhone ? (compatibilities?.length ? <ul>{compatibilities.map((device, index) => <li key={index}><strong>{device.manufacturer} {device.model}</strong><small>{device.variant || "كل الإصدارات المحددة"}{device.notes ? ` · ${device.notes}` : ""}</small></li>)}</ul> : <p>لم يضف البائع بيانات توافق الأجهزة لهذا المنتج.</p>) : <p>لا تنطبق بيانات توافق المركبات أو الهواتف على هذا القسم. راجع مواصفات القطعة ورقمها المرجعي قبل الشراء.</p>}
          </section>
          <section className="product-detail-panel">
            <h2>معلومات البائع</h2>
            {seller ? <><strong>{seller.display_name}</strong><p>{seller.city} · بائع معتمد على QETAA</p></> : <p>بيانات البائع غير متاحة حالياً.</p>}
            <p className="product-detail-note">تراجع QETAA طلبات انضمام البائعين والمنتجات قبل نشرها.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
