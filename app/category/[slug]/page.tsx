"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/src/lib/supabase/client";

type Scope = "automotive" | "phones" | "equipment" | "engineering" | "surplus";
type Product = { id:string; title_ar:string; title_en:string|null; description:string|null; brand:string|null; sku:string|null; condition:string; image_url:string|null; is_demo:boolean; categories:{name_ar:string;scope:string} };

const categoryInfo:Record<Scope,{title:string;subtitle:string;icon:string}> = {
 automotive:{title:"قطع غيار السيارات",subtitle:"ابحث حسب المركبة أو رقم القطعة",icon:"🚗"},
 phones:{title:"قطع غيار الهواتف",subtitle:"ابحث حسب الشركة والطراز",icon:"📱"},
 equipment:{title:"قطع المعدات والآلات",subtitle:"المعدات الصناعية والهيدروليك والنيوماتيك",icon:"⚙️"},
 engineering:{title:"الأجهزة والأدوات الهندسية",subtitle:"أجهزة القياس والفحص والمختبرات",icon:"🧰"},
 surplus:{title:"قطع مستعملة وفائضة",subtitle:"مستعمل وجديد غير مستخدم وفائض المشاريع",icon:"♻️"}
};

export default function CategoryPage(){
 const params=useParams<{slug:string}>();
 const slug=params.slug as Scope;
 const info=categoryInfo[slug];
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState(false);
 const [query,setQuery]=useState("");
 useEffect(()=>{
  if(!info){setLoading(false);return;}
  let cancelled=false;
  (async()=>{
   try{
    const supabase=createClient();
    const {data,error}=await supabase.from("products").select("id,title_ar,title_en,description,brand,sku,condition,image_url,is_demo,categories!inner(name_ar,scope)").eq("status","active").eq("categories.scope",slug).order("created_at",{ascending:false}).limit(100);
    if(error)throw error;
    if(!cancelled)setProducts((data??[]) as unknown as Product[]);
   }catch{if(!cancelled)setError(true);}
   finally{if(!cancelled)setLoading(false);}
  })();
  return()=>{cancelled=true;};
 },[slug,info]);
 const filtered=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase("ar");
  return products.filter(p=>!q||[p.title_ar,p.title_en,p.brand,p.sku,p.description].filter(Boolean).join(" ").toLocaleLowerCase("ar").includes(q));
 },[products,query]);
 if(!info)return <main className="category-page" dir="rtl"><Link className="category-back" href="/">← العودة للأقسام</Link><h1>القسم غير موجود</h1></main>;
 return <main dir="rtl">
  <header className="site-header">
   <Link className="brand" href="/"><span className="brand-mark">Q</span><span className="brand-name">QETAA</span></Link>
   <Link className="header-action" href="/auth">دخول / حساب جديد</Link>
  </header>
  <section className="category-page">
   <div className="category-page-top"><Link className="category-back" href="/">→ العودة إلى الأقسام</Link><span className="section-kicker">QETAA / الأقسام</span></div>
   <div className="category-page-title"><span className="category-icon" aria-hidden="true">{info.icon}</span><div><h1>{info.title}</h1><p>{info.subtitle}</p></div></div>
   <input className="category-search" aria-label="البحث داخل هذا القسم" placeholder="ابحث داخل هذا القسم بالاسم أو رقم القطعة..." value={query} onChange={e=>setQuery(e.target.value)}/>
   <p className="demo-note">{error?"تعذر تحميل منتجات هذا القسم حالياً.":loading?"جارٍ تحميل منتجات القسم...":`عدد النتائج: ${filtered.length}`}</p>
   <div className="product-grid">
    {filtered.map(p=><article className="product-card" key={p.id}>
     <div className={`product-visual ${slug}`}>{p.image_url?<img src={p.image_url} alt={p.title_ar} loading="lazy"/>:<span>{info.icon}</span>}<small>{p.brand||p.sku||info.title}</small>{p.is_demo&&<span className="demo-product-badge">بيانات تجريبية</span>}</div>
     <div className="product-info"><span className="product-type">{p.brand||p.sku||info.title}</span><h3>{p.title_ar||p.title_en||"قطعة غيار"}</h3><p>{p.description|| (p.condition==="used"?"قطعة مستعملة":"قطعة جديدة")}</p><Link className="account-home" href={`/product/${p.id}`}>عرض التفاصيل <span>←</span></Link></div>
    </article>)}
    {!loading&&!error&&filtered.length===0&&<div className="empty-state">لا توجد منتجات مطابقة في هذا القسم حالياً.</div>}
   </div>
  </section>
 </main>;
}
