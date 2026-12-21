import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };
const requestWindow = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS = 8;
const WINDOW_MS = 60_000;

function limited(ip: string) {
  const now = Date.now();
  const current = requestWindow.get(ip);
  if (!current || current.resetAt <= now) {
    requestWindow.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS;
}

function extractText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const output = (payload as { output?: Array<{ content?: Array<{ type?: string; text?: string }> }> }).output ?? [];
  return output.flatMap(item => item.content ?? [])
    .filter(part => part.type === "output_text" && typeof part.text === "string")
    .map(part => part.text)
    .join("\n").trim();
}

export async function POST(request: NextRequest) {
  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (limited(ip)) {
    return NextResponse.json({ error: "تم تجاوز عدد الرسائل المسموح. حاول بعد دقيقة." }, { status: 429 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "المساعد الذكي غير مفعّل بعد. يلزم إعداد مفتاح الخدمة على الخادم." }, { status: 503 });
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "تعذر قراءة الرسالة." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
  const safeMessages = messages.filter((message): message is ChatMessage =>
    !!message && (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" && message.content.trim().length > 0 &&
    message.content.length <= 1200
  );
  if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
    return NextResponse.json({ error: "اكتب سؤالك أولاً." }, { status: 400 });
  }

  let catalogContext = "كتالوج المنتجات غير متاح حالياً. لا تخترع منتجات أو أسعاراً أو مخزوناً.";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data } = await supabase.from("products")
        .select("id,title_ar,title_en,description,brand,sku,condition,categories(name_ar,scope),product_prices(currency_code,amount,is_active),inventory_levels(quantity,reserved_quantity,location_code),product_part_numbers(part_number,number_type),vehicle_fitments(make,model,year_start,year_end,engine_code,trim),phone_compatibilities(manufacturer,model,variant)")
        .eq("status", "active").eq("is_demo", false).limit(12);
      if (data?.length) catalogContext = JSON.stringify(data);
      else catalogContext = "لا توجد منتجات نشطة في الكتالوج حالياً.";
    } catch {
      catalogContext = "تعذر الوصول إلى الكتالوج. لا تخترع منتجات أو أسعاراً أو مخزوناً.";
    }
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
        store: false,
        max_output_tokens: 450,
        instructions: [
          "أنت مساعد QETAA لخدمة الباحثين عن قطع الغيار في منصة عربية.",
          "أجب بالعربية الواضحة وباختصار، واسأل عن نوع المركبة أو الجهاز والموديل والسنة ورقم القطعة عند الحاجة.",
          "استخدم بيانات الكتالوج المرفقة فقط عند ذكر منتجات محددة. يمكنك ذكر السعر والعملة من product_prices، والكمية المتاحة فقط بعد طرح reserved_quantity من quantity في inventory_levels. لا تحوّل العملات ولا تخترع أي سعر أو مخزون أو توفر.",
          "اعتمد أرقام القطع والتوافق فقط على product_part_numbers وvehicle_fitments وphone_compatibilities المرفقة. لا تستنتج توافقاً غير مذكور.",
          "إذا لم تجد القطعة في البيانات، وضّح ذلك واقترح أن يرسل المستخدم رقم القطعة أو تفاصيلها لطلب توفيرها.",
          "لا تعدّل طلبات أو أسعاراً أو مخزوناً، ولا تطلب كلمات مرور أو بيانات دفع."
        ].join("\n"),
        input: [
          { role: "developer", content: "بيانات الكتالوج النشطة (قد تكون غير مكتملة): " + catalogContext },
          ...safeMessages.map(message => ({ role: message.role, content: message.content.trim() }))
        ]
      })
    });
    if (!response.ok) {
      return NextResponse.json({ error: response.status === 429 ? "الخدمة مشغولة حالياً، حاول بعد قليل." : "تعذر الاتصال بالمساعد حالياً." }, { status: response.status === 429 ? 503 : 502 });
    }
    const answer = extractText(await response.json());
    if (!answer) return NextResponse.json({ error: "لم يصل رد صالح من المساعد." }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "انقطع الاتصال بالمساعد. حاول مرة أخرى." }, { status: 502 });
  }
}
