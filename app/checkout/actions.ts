"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/src/lib/supabase/server";

const field = (formData: FormData, key: string, max = 200) => {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
};

export async function submitCheckout(formData: FormData) {
  const productId = field(formData, "product_id", 36);
  const quantity = Number(field(formData, "quantity", 4));
  const currency = field(formData, "currency_code", 3).toUpperCase();
  const fullName = field(formData, "full_name", 120);
  const phone = field(formData, "phone", 24).replace(/[\\s()-]/g, "");
  const city = field(formData, "city", 100);
  const address = field(formData, "address", 500);
  const note = field(formData, "customer_note", 1000);

  if (!/^[0-9a-f-]{36}$/i.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999 ||
      !["YER", "USD", "SAR"].includes(currency) || fullName.length < 2 ||
      !/^\\+?[0-9]{7,18}$/.test(phone) || city.length < 2 || address.length < 4) {
    redirect(`/checkout?product=${encodeURIComponent(productId)}&error=invalid`);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth?next=${encodeURIComponent(`/checkout?product=${productId}`)}`);

  const { data: orderId, error } = await supabase.rpc("create_customer_order", {
    p_items: [{ product_id: productId, quantity }],
    p_currency_code: currency,
    p_shipping_address: { full_name: fullName, phone, city, address },
    p_customer_note: note || null,
  });

  if (error || !orderId) {
    const reason = error?.message ?? "";
    const code = reason.includes("insufficient_stock") ? "stock" :
      reason.includes("price_unavailable") ? "price" :
      reason.includes("product_unavailable") ? "product" : "failed";
    redirect(`/checkout?product=${productId}&error=${code}`);
  }

  revalidatePath("/account");
  revalidatePath("/admin/operations");
  redirect(`/account?order=created#orders`);
}
