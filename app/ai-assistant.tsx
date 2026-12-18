"use client";

import { FormEvent, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export default function QetaaAIAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "مرحباً بك في QETAA. أستطيع مساعدتك في البحث عن قطعة الغيار المناسبة. ما القطعة التي تبحث عنها؟" }
  ]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-8) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر إرسال الرسالة.");
      setMessages(current => [...current, { role: "assistant", content: data.answer }]);
    } catch (error) {
      setMessages(current => [...current, { role: "assistant", content: error instanceof Error ? error.message : "حدث خطأ غير متوقع." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="qetaa-ai-root" dir="rtl">
      {open && <section className="qetaa-ai-panel" aria-label="مساعد QETAA الذكي">
        <header className="qetaa-ai-head">
          <span className="qetaa-ai-avatar">Q</span>
          <span><strong>مساعد QETAA الذكي</strong><small>مساعد البحث عن قطع الغيار</small></span>
          <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق المساعد">×</button>
        </header>
        <div className="qetaa-ai-messages" aria-live="polite">
          {messages.map((message, index) => <div key={index} className={`qetaa-ai-message ${message.role}`}>{message.content}</div>)}
          {busy && <div className="qetaa-ai-message assistant">جارٍ التفكير والبحث...</div>}
        </div>
        <form className="qetaa-ai-form" onSubmit={send}>
          <input value={input} onChange={event => setInput(event.target.value)} maxLength={1200} placeholder="اكتب اسم القطعة أو استفسارك..." aria-label="رسالتك للمساعد" disabled={busy} />
          <button type="submit" disabled={busy || !input.trim()} aria-label="إرسال الرسالة">إرسال</button>
        </form>
        <p className="qetaa-ai-note">قد تحتاج معلومات التوافق والتوفر إلى تأكيد من البائع.</p>
      </section>}
      <button className="qetaa-ai-launcher" type="button" onClick={() => setOpen(value => !value)} aria-expanded={open}>
        <span>✦</span>{open ? "إغلاق المساعد" : "اسأل مساعد QETAA"}
      </button>
    </div>
  );
}
