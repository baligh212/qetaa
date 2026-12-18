"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/src/lib/supabase/client";

type Category = "all" | "automotive" | "phones" | "equipment" | "engineering" | "surplus";

type CatalogProduct = {
  id: string;
  name: string;
  category: Exclude<Category, "all">;
  type: string;
  detail: string;
  icon: string;
  searchable: string;
  imageUrl: string | null;
  isDemo: boolean;
};

const categories = [
  { id: "automotive" as const, title: "قطع غيار السيارات", subtitle: "ابحث حسب المركبة أو رقم القطعة", icon: "automotive" },
  { id: "phones" as const, title: "قطع غيار الهواتف", subtitle: "ابحث حسب الشركة والطراز", icon: "phones" },
  { id: "equipment" as const, title: "قطع المعدات والآلات", subtitle: "المعدات الصناعية والهيدروليك والنيوماتيك", icon: "equipment" },
  { id: "engineering" as const, title: "الأجهزة والأدوات الهندسية", subtitle: "أجهزة القياس والفحص والمختبرات", icon: "engineering" },
  { id: "surplus" as const, title: "قطع مستعملة وفائضة", subtitle: "مستعمل وجديد غير مستخدم وفائض المشاريع", icon: "surplus" },
];


function CategoryGlyph({ kind }: { kind: Exclude<Category, "all"> }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true" {...common}>
      {kind === "automotive" && <g><path d="M9 28h30l-3-10a4 4 0 0 0-4-3H16a4 4 0 0 0-4 3L9 28Z"/><path d="M7 28v8h5v-4h24v4h5v-8M13 23h22"/><circle cx="16" cy="29" r="2"/><circle cx="32" cy="29" r="2"/></g>}
      {kind === "phones" && <g><rect x="14" y="5" width="20" height="38" rx="4"/><path d="M20 10h8M21 37h6"/><circle cx="24" cy="33" r="1"/></g>}
      {kind === "equipment" && <g><path d="M7 15h34v24H7zM13 15V9h22v6M13 39v4m22-4v4M18 23h12M18 29h12"/><circle cx="24" cy="34" r="2"/></g>}
      {kind === "engineering" && <g><path d="m10 36 22-25 7 6-22 25-7-6Z"/><path d="m28 15 5 4M24 20l3 3M20 25l5 4M16 30l3 3M12 35l3 3M8 9h12M8 9v12"/></g>}
      {kind === "surplus" && <g><path d="M18 10h12l-3-4M30 10l-3 5M35 20l6 10-5 1M41 30H28M30 38H18l3 4M18 38l3-5M13 28 7 18l5-2M7 18h13M18 10l6 10m11 0-6 10M18 38l6-10"/></g>}
    </svg>
  );
}

export default function HomePage() {
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadProducts = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("products")
          .select("id,title_ar,title_en,description,brand,sku,condition,image_url,is_demo,categories!inner(name_ar,scope)")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(48);
        if (error) throw error;
        const rows = (data ?? []) as unknown as Array<{
          id: string; title_ar: string; title_en: string | null; description: string | null;
          brand: string | null; sku: string | null; condition: string; image_url: string | null; is_demo: boolean;
          categories: { name_ar: string; scope: string };
        }>;
        if (!cancelled) {
          setProducts(rows.flatMap((row) => {
            const scope = row.categories.scope;
            if (!["automotive", "phones", "equipment", "engineering", "surplus"].includes(scope)) return [];
            const name = row.title_ar || row.title_en || "قطعة غيار";
            const type = row.brand || row.sku || row.categories.name_ar;
            const detail = row.description || (row.condition === "used" ? "قطعة مستعملة" : row.condition === "refurbished" ? "قطعة مجددة" : "قطعة جديدة");
            const icon = scope;
            return [{ id: row.id, name, category: scope as Exclude<Category, "all">, type, detail, icon, imageUrl: row.image_url, isDemo: row.is_demo, searchable: [name, row.title_en, row.brand, row.sku, row.description, row.categories.name_ar].filter(Boolean).join(" ").toLocaleLowerCase("ar") }];
          }));
        }
      } catch {
        if (!cancelled) setCatalogError(true);
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    };
    void loadProducts();
    return () => { cancelled = true; };
  }, []);

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ar");
    return products.filter((product) => {
      const matchesCategory = category === "all" || product.category === category;
      const matchesQuery =
        !normalized ||
        product.searchable.includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [category, query, products]);

  return (
    <main>
      <div className="announcement">QETAA — منصة واحدة للعثور على القطعة المناسبة</div>
      <header className="site-header">
        <a className="brand" href="/" aria-label="QETAA الصفحة الرئيسية">
          <span className="brand-mark">Q</span>
          <span className="brand-name">QETAA</span>
        </a>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <a href="#categories">الأقسام</a>
          <a href="#products">المنتجات</a>
          <a href="#how">كيف تعمل المنصة؟</a>
        </nav>
        <a className="header-action" href="/auth">دخول / حساب جديد</a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> قطع غيار بثقة ووضوح</span>
          <h1>كل قطعة تحتاجها،<br /><span>في مكانها.</span></h1>
          <p className="hero-description">
            ابحث عن قطع السيارات والهواتف والمعدات الصناعية والأدوات الهندسية والقطع المستعملة والفائضة، أو أرسل طلب توفير لما تحتاجه.
          </p>
          <div className="search-panel" role="search">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              aria-label="ابحث عن اسم القطعة أو رقمها"
              placeholder="ابحث باسم القطعة أو رقمها..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }}
            />
            <button type="button" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>
              ابحث الآن
            </button>
          </div>
          <div className="hero-points">
            <span>✓ منتجات من مصادر واضحة</span>
            <span>✓ طلب توفير للقطع النادرة</span>
          </div>
        </div>
        <div className="hero-art" aria-label="رسم تجريدي لقطع ومكونات">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-card art-card-main">
            <span className="art-symbol">Q</span>
            <strong>QETAA</strong>
            <small>PARTS MARKETPLACE</small>
          </div>
          <div className="floating-part part-one">⚙</div>
          <div className="floating-part part-two">▣</div>
          <div className="floating-part part-three">✧</div>
        </div>
      </section>

      <section className="trust-strip" aria-label="مميزات المنصة">
        <div><span>01</span><strong>بحث متخصص</strong><small>بالاسم ورقم القطعة</small></div>
        <div><span>02</span><strong>طلب توفير</strong><small>للقطع غير المتاحة</small></div>
        <div><span>03</span><strong>مراجعة البائعين</strong><small>قبل تفعيل حسابات البيع</small></div>
      </section>

      <section className="section-block" id="categories">
        <div className="section-heading">
          <div><span className="section-kicker">ابدأ من هنا</span><h2>اختر القسم المناسب</h2></div>
          <p>تجربة بحث مصممة حسب نوع القطعة التي تحتاجها.</p>
        </div>
        <div className="category-grid">
          {categories.map((item) => (
            <button className="category-card" key={item.id} onClick={() => { setCategory(item.id); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span className={`category-icon ${item.id}`}><CategoryGlyph kind={item.id} /></span>
              <span className="category-text"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
              <span className="category-arrow">←</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section-block products-section" id="products">
        <div className="section-heading">
          <div><span className="section-kicker">استكشف الكتالوج</span><h2>منتجات مختارة</h2></div>
          <div className="filter-tabs" aria-label="تصفية المنتجات">
            <button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}>الكل</button>
            {categories.map((item) => <button key={item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)}>{item.title}</button>)}
          </div>
        </div>
        <p className="demo-note">{catalogError ? "تعذر تحميل الكتالوج حالياً. حاول تحديث الصفحة لاحقاً." : loadingProducts ? "جارٍ تحميل المنتجات المنشورة..." : products.length ? `يعرض الكتالوج ${filteredProducts.length} من المنتجات المنشورة.` : "لا توجد منتجات منشورة حالياً. يمكنك إرسال طلب توفير للقطعة التي تبحث عنها."}</p>
        <div className="product-grid">
          {filteredProducts.length ? filteredProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className={`product-visual ${product.category}`}>{product.imageUrl ? <img src={product.imageUrl} alt={product.name} loading="lazy" /> : <CategoryGlyph kind={product.category} />}<small>{product.type}</small>{product.isDemo && <span className="demo-product-badge">بيانات تجريبية</span>}</div>
              <div className="product-info"><span className="product-type">{product.type}</span><h3>{product.name}</h3><p>{product.detail}</p><a className="account-home" href={`/product/${product.id}`}>عرض التفاصيل <span>←</span></a></div>
            </article>
          )) : <div className="empty-state">{loadingProducts ? "جارٍ تحميل المنتجات..." : catalogError ? "تعذر الاتصال بالكتالوج. يرجى المحاولة لاحقاً." : "لا توجد منتجات منشورة حالياً في هذا القسم. أرسل طلب توفير وسنساعدك في العثور على القطعة."}</div>}
        </div>
      </section>

      <section className="request-banner" id="request">
        <div><span className="section-kicker">لم تجد القطعة؟</span><h2>خلّ البحث علينا.</h2><p>أرسل طلب توفير وسنعمل على توجيهه إلى البائعين المناسبين.</p></div>
        <a className="request-cta" href="/auth?next=/account#request-form">أرسل طلب توفير <span>←</span></a>
      </section>

      <section className="how-section" id="how">
        <span className="section-kicker">خطوات بسيطة</span><h2>كيف تعمل QETAA؟</h2>
        <div className="steps-grid">
          <div><span>1</span><strong>ابحث</strong><p>اكتب اسم القطعة أو رقمها وحدد القسم والمواصفات المناسبة.</p></div>
          <div><span>2</span><strong>قارن</strong><p>راجع تفاصيل المنتج والتوفر ومعلومات البائع.</p></div>
          <div><span>3</span><strong>اطلب</strong><p>اشترِ القطعة المتاحة أو اطلب توفير ما تحتاجه.</p></div>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="/"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></a>
        <p>كل قطعة.. في مكانها.</p>
        <nav className="footer-links" aria-label="روابط السياسات">
          <a href="/terms">شروط الاستخدام</a>
          <a href="/privacy">سياسة الخصوصية</a>
          <a href="/returns">الاستبدال والإرجاع</a>
          <a href="/seller/register">انضم كبائع</a>
        </nav>
        <small>© {new Date().getFullYear()} QETAA. جميع الحقوق محفوظة.</small>
      </footer>
    </main>
  );
}
