import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const conditionLabels: Record<string, string> = {
  new: "جديد", used: "مستعمل", refurbished: "مجدّد",
};

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("products")
    .select("title_ar,description").eq("id", id).eq("status", "active").maybeSingle();
  return { title: data?.title_ar ? `${data.title_ar} | QETAA` : "تفاصيل المنتج | QETAA",
    description: data?.description || "تفاصيل وأسعار قطع الغيار على منصة QETAA" };
}

export default async function ProductDetailsPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: product } = await supabase.from("products")
    .select("id,title_ar,title_en,description,brand,sku,condition,created_at,category_id,seller_id,categories(name_ar,scope)")
    .eq("id", id).eq("status", "active").maybeSingle();
  if (!product) notFound();

  const [{ data: prices }, { data: stocks }, { data: seller }, { data: partNumbers }, { data: vehicleFitments }, { data: phoneCompatibilities }] = await Promise.all([
    supabase.from("product_prices").select("currency_code,amount").eq("product_id", id).eq("is_active", true).order("currency_code"),
    supabase.from("inventory_levels").select("quantity,reserved_quantity,location_code").eq("product_id", id),
    product.seller_id ? supabase.from("seller_profiles").select("display_name,city,status").eq("id", product.seller_id).eq("status", "approved").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("product_part_numbers").select("part_number,number_type").eq("product_id", id).limit(20),
    supabase.from("vehicle_fitments").select("make,model,year_start,year_end,engine_code,trim,notes").eq("product_id", id).limit(30),
    supabase.from("phone_compatibilities").select("manufacturer,model,variant,notes").eq("product_id", id).limit(30),
  ]);

  const available = (stocks ?? []).reduce((sum, row) => sum + Math.max(0, row.quantity - row.reserved_quantity), 0);
  const category = product.categories as unknown as { name_ar: string; scope: string } | null;
  const isAutomotive = category?.scope === "automotive";

  return (
    <main className="account-shell">
      <header className="account-header">
        <Link href="/" className="brand"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <nav className="seller-header-actions"><Link href="/#categories">الأقسام</Link><Link href="/account">حسابي</Link><Link href="/seller">بوابة البائعين</Link></nav>
      </header>
      <div className="account-content">
        <p className="section-kicker"><Link href="/">الرئيسية</Link> / {category?.name_ar || "المنتجات"}</p>
        <section className="account-card">
          <span className="seller-status approved">{category?.name_ar || "قطعة غيار"}</span>
          <h1>{product.title_ar}</h1>
          {product.title_en && <p dir="ltr">{product.title_en}</p>}
          <p>{product.description || "لا توجد تفاصيل إضافية لهذا المنتج حالياً."}</p>
          <div className="account-detail"><span>الماركة</span><strong>{product.brand || "غير محددة"}</strong></div>
          <div className="account-detail"><span>رقم القطعة</span><strong dir="ltr">{product.sku || "غير محدد"}</strong></div>
          <div className="account-detail"><span>الحالة</span><strong>{conditionLabels[product.condition] || product.condition}</strong></div>
          <div className="account-detail"><span>المخزون المتاح</span><strong>{available > 0 ? available : "غير متوفر حالياً"}</strong></div>
          <div className="account-detail"><span>البائع</span><strong>{seller?.display_name || "إدارة QETAA"}</strong></div>
          {seller?.city && <div className="account-detail"><span>المدينة</span><strong>{seller.city}</strong></div>}
          <h2>الأسعار المتاحة</h2>
          {!prices?.length ? <p className="seller-empty">لم يحدد سعر لهذا المنتج بعد.</p> :
            prices.map((price) => <div className="account-detail" key={price.currency_code}><span>{price.currency_code}</span><strong>{Number(price.amount).toLocaleString("en-US")} {price.currency_code}</strong></div>)}
          {available > 0 && !!prices?.length
            ? <Link className="seller-primary-link" href={`/checkout?product=${product.id}`}>اطلب هذا المنتج ←</Link>
            : <p className="request-feedback error">لا يمكن إتمام الطلب حتى يتوفر مخزون وسعر نشط.</p>}
        </section>

        {!!partNumbers?.length && <section className="request-form-card">
          <span className="section-kicker">التعريف الفني</span><h2>أرقام القطعة المرجعية</h2>
          {partNumbers.map((row) => <div className="account-detail" key={row.part_number}><span>{row.number_type === "oem" ? "رقم OEM" : row.number_type}</span><strong dir="ltr">{row.part_number}</strong></div>)}
        </section>}

        {isAutomotive && !!vehicleFitments?.length && <section className="request-form-card">
          <span className="section-kicker">التوافق</span><h2>السيارات المتوافقة</h2>
          {vehicleFitments.map((fit, index) => <article className="seller-product-row" key={index}>
            <strong>{fit.make} {fit.model}</strong>
            <small>{fit.year_start || "—"} – {fit.year_end || "—"} {fit.engine_code ? ` · ${fit.engine_code}` : ""} {fit.trim ? ` · ${fit.trim}` : ""}</small>
            {fit.notes && <small>{fit.notes}</small>}
          </article>)}
          <p className="request-form-intro">تحقق من رقم القطعة ومواصفات مركبتك قبل الشراء؛ لا تعتمد على الاسم وحده.</p>
        </section>}

        {!isAutomotive && !!phoneCompatibilities?.length && <section className="request-form-card">
          <span className="section-kicker">التوافق</span><h2>أجهزة الهواتف المتوافقة</h2>
          {phoneCompatibilities.map((fit, index) => <article className="seller-product-row" key={index}>
            <strong>{fit.manufacturer} {fit.model}</strong>
            {fit.variant && <small>{fit.variant}</small>}
            {fit.notes && <small>{fit.notes}</small>}
          </article>)}
        </section>}
        <section className="request-form-card">
          <h2>لم تجد ما يناسبك؟</h2><p>أرسل طلب توفير بمواصفات القطعة وسيتاح للبائعين تقديم عروض.</p>
          <Link className="seller-primary-link" href="/auth?next=/account#request-form">إرسال طلب توفير ←</Link>
        </section>
      </div>
    </main>
  );
}
