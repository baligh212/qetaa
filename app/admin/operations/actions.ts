"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/src/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/admin/operations");
  const { data: allowed, error } = await supabase.rpc("is_platform_admin");
  if (error || allowed !== true) redirect("/account?notice=forbidden");
  return supabase;
}

const value = (formData: FormData, key: string, max = 120) => {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
};
const validId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function updateOrderStatus(formData: FormData) {
  const supabase = await requireAdmin();
  const id = value(formData, "order_id", 64);
  const status = value(formData, "status", 24);
  const allowed = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  if (!validId(id) || !allowed.includes(status)) redirect("/admin/operations?error=invalid");
  const { error } = await supabase.from("orders")
    .update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect("/admin/operations?error=save");
  revalidatePath("/admin/operations");
  redirect("/admin/operations?notice=order-updated");
}

export async function saveInventoryLevel(formData: FormData) {
  const supabase = await requireAdmin();
  const productId = value(formData, "product_id", 64);
  const location = value(formData, "location_code", 40) || "default";
  const quantityRaw = value(formData, "quantity", 12);
  const quantity = Number(quantityRaw);
  if (!validId(productId) || !/^[a-zA-Z0-9_-]{1,40}$/.test(location) ||
      !Number.isInteger(quantity) || quantity < 0 || quantity > 10000000) {
    redirect("/admin/operations?error=invalid");
  }
  const { data: existing, error: lookupError } = await supabase.from("inventory_levels")
    .select("id").eq("product_id", productId).eq("location_code", location).maybeSingle();
  if (lookupError) redirect("/admin/operations?error=save");
  const saved = existing
    ? await supabase.from("inventory_levels").update({ quantity, updated_at: new Date().toISOString() }).eq("id", existing.id)
    : await supabase.from("inventory_levels").insert({ product_id: productId, location_code: location, quantity });
  if (saved.error) redirect("/admin/operations?error=save");
  revalidatePath("/admin/operations");
  redirect("/admin/operations?notice=stock-updated");
}

export async function saveProductPrice(formData: FormData) {
  const supabase = await requireAdmin();
  const productId = value(formData, "product_id", 64);
  const currency = value(formData, "currency_code", 3).toUpperCase();
  const amount = Number(value(formData, "amount", 32));
  if (!validId(productId) || !["YER", "USD", "SAR"].includes(currency) ||
      !Number.isFinite(amount) || amount <= 0 || amount > 999999999) {
    redirect("/admin/operations?error=invalid");
  }
  const { data: existing, error: lookupError } = await supabase.from("product_prices")
    .select("id").eq("product_id", productId).eq("currency_code", currency).maybeSingle();
  if (lookupError) redirect("/admin/operations?error=save");
  const saved = existing
    ? await supabase.from("product_prices").update({ amount, is_active: true }).eq("id", existing.id)
    : await supabase.from("product_prices").insert({ product_id: productId, currency_code: currency, amount, is_active: true });
  if (saved.error) redirect("/admin/operations?error=save");
  revalidatePath("/admin/operations");
  revalidatePath("/");
  redirect("/admin/operations?notice=price-updated");
}
