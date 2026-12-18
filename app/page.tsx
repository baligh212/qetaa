import Link from "next/link";
import QetaaAIAssistant from "./ai-assistant";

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
  return (
    <main className="home-screen">
      <div className="announcement">QETAA — منصة واحدة للعثور على القطعة المناسبة</div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="QETAA الصفحة الرئيسية">
          <span className="brand-mark">Q</span><span className="brand-name">QETAA</span>
        </Link>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <a href="#categories">الأقسام</a>
        </nav>
        <Link className="header-action" href="/auth">دخول / حساب جديد</Link>
      </header>
      <section className="hero home-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> قطع غيار بثقة ووضوح</span>
          <h1>كل قطعة تحتاجها،<br /><span>في مكانها.</span></h1>
          <p className="hero-description">اختر القسم المناسب لتصفح القطع وبياناتها في صفحة مستقلة ومنظمة.</p>
          <div className="hero-points">
            <span>✓ خمسة أقسام متخصصة</span><span>✓ طلب توفير للقطع النادرة</span>
          </div>
        </div>
        <div className="hero-art" aria-label="هوية منصة QETAA">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-card art-card-main"><span className="art-symbol">Q</span><strong>QETAA</strong><small>PARTS MARKETPLACE</small></div>
          <div className="floating-part part-one">⚙</div><div className="floating-part part-two">▣</div><div className="floating-part part-three">✧</div>
        </div>
      </section>
      <section className="section-block home-categories" id="categories">
        <div className="section-heading home-category-heading">
          <div><span className="section-kicker">تصفح حسب التخصص</span><h2>اختر القسم</h2></div>
          <p>اضغط على الأيقونة لفتح صفحة القسم وبياناته فقط.</p>
        </div>
        <div className="category-grid home-category-grid">
          {categories.map((item) => (
            <Link className="category-card home-category-card" key={item.id} href={`/category/${item.id}`}>
              <span className={`category-icon ${item.id}`}><CategoryGlyph kind={item.id} /></span>
              <span className="category-text"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
              <span className="category-arrow">←</span>
            </Link>
          ))}
        </div>
      </section>
      <QetaaAIAssistant />
      <footer className="site-footer">
        <Link className="brand footer-brand" href="/"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
        <p>كل قطعة.. في مكانها.</p>
        <nav className="footer-links" aria-label="روابط السياسات">
          <a href="/terms">شروط الاستخدام</a><a href="/privacy">سياسة الخصوصية</a>
          <a href="/returns">الاستبدال والإرجاع</a><a href="/seller/register">انضم كبائع</a>
        </nav>
        <small>© {new Date().getFullYear()} QETAA. جميع الحقوق محفوظة.</small>
      </footer>
    </main>
  );
}
