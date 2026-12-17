"use client";

import { useMemo, useState } from "react";

type Category = "all" | "cars" | "phones";

const products = [
  { id: 1, name: "فلتر زيت المحرك", category: "cars" as const, type: "قطع سيارات", detail: "مثال توضيحي · يلزم تحديد المركبة", icon: "⚙️" },
  { id: 2, name: "شاشة بديلة للهاتف", category: "phones" as const, type: "قطع هواتف", detail: "مثال توضيحي · يلزم تحديد الطراز", icon: "▣" },
  { id: 3, name: "فحمات فرامل أمامية", category: "cars" as const, type: "قطع سيارات", detail: "مثال توضيحي · التوافق غير مؤكد", icon: "◈" },
  { id: 4, name: "بطارية هاتف", category: "phones" as const, type: "قطع هواتف", detail: "مثال توضيحي · يلزم تحديد الطراز", icon: "▰" },
];

const categories = [
  { id: "cars" as const, title: "قطع غيار السيارات", subtitle: "ابحث حسب المركبة أو رقم القطعة", icon: "🚘" },
  { id: "phones" as const, title: "قطع غيار الهواتف", subtitle: "ابحث حسب الشركة والطراز", icon: "📱" },
];

export default function HomePage() {
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ar");
    return products.filter((product) => {
      const matchesCategory = category === "all" || product.category === category;
      const matchesQuery =
        !normalized ||
        product.name.toLocaleLowerCase("ar").includes(normalized) ||
        product.type.toLocaleLowerCase("ar").includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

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
            ابحث عن قطع غيار السيارات والهواتف الذكية، أو أرسل طلب توفير للقطعة التي لم تجدها.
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
              <span className="category-icon">{item.icon}</span>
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
            <button className={category === "cars" ? "active" : ""} onClick={() => setCategory("cars")}>السيارات</button>
            <button className={category === "phones" ? "active" : ""} onClick={() => setCategory("phones")}>الهواتف</button>
          </div>
        </div>
        <p className="demo-note">هذه بطاقات تجريبية لعرض التصميم فقط، وليست عروض بيع أو أسعار فعلية.</p>
        <div className="product-grid">
          {filteredProducts.length ? filteredProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className={`product-visual ${product.category}`}><span>{product.icon}</span><small>{product.type}</small></div>
              <div className="product-info"><span className="product-type">{product.type}</span><h3>{product.name}</h3><p>{product.detail}</p><button onClick={() => setQuery(product.name)}>اعرف المزيد <span>←</span></button></div>
            </article>
          )) : <div className="empty-state">لا توجد نتائج مطابقة. جرّب كلمة بحث أخرى.</div>}
        </div>
      </section>

      <section className="request-banner" id="request">
        <div><span className="section-kicker">لم تجد القطعة؟</span><h2>خلّ البحث علينا.</h2><p>أرسل طلب توفير وسنعمل على توجيهه إلى البائعين المناسبين.</p></div>
        <a className="request-cta" href="/auth?next=/account#request-form">أرسل طلب توفير <span>←</span></a>
      </section>

      <section className="how-section" id="how">
        <span className="section-kicker">خطوات بسيطة</span><h2>كيف تعمل QETAA؟</h2>
        <div className="steps-grid">
          <div><span>1</span><strong>ابحث</strong><p>اكتب اسم القطعة أو رقمها وحدد نوع المركبة أو الجهاز.</p></div>
          <div><span>2</span><strong>قارن</strong><p>راجع تفاصيل المنتج والتوفر ومعلومات البائع.</p></div>
          <div><span>3</span><strong>اطلب</strong><p>اشترِ القطعة المتاحة أو اطلب توفير ما تحتاجه.</p></div>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="/"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></a>
        <p>كل قطعة.. في مكانها.</p>
        <small>© {new Date().getFullYear()} QETAA. جميع الحقوق محفوظة.</small>
      </footer>
    </main>
  );
}
