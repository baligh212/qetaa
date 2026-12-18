"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/src/lib/supabase/server";

const value = (form: FormData, key: string, max = 160) => {
  const raw = form.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
};

export async function registerSeller(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller/register");

  const displayName = value(formData, "display_name", 100);
  const city = value(formData, "city", 100) || "عدن";
  const legalName = value(formData, "legal_name", 160);
  const phone = value(formData, "contact_phone", 24).replace(/[\s()-]/g, "");
  const email = value(formData, "contact_email", 254) || user.email || "";

  if (displayName.length < 2 || !/^\+?[0-9]{7,18}$/.test(phone)) {
    redirect("/seller/register?error=invalid");
  }

  const { error } = await supabase.rpc("register_seller", {
    p_display_name: displayName,
    p_city: city,
    p_legal_name: legalName,
    p_contact_phone: phone,
    p_contact_email: email,
  });
  if (error) {
    if (error.code === "23505") redirect("/seller?notice=exists");
    redirect("/seller/register?error=save");
  }

  revalidatePath("/seller");
  redirect("/seller?notice=submitted");
}

export async function createSellerProduct(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller");

  const title = value(formData, "title_ar", 160);
  const brand = value(formData, "brand", 100) || null;
  const sku = value(formData, "sku", 100) || null;
  const description = value(formData, "description", 1200) || null;
  const condition = value(formData, "condition", 20);
  const categoryId = value(formData, "category_id", 64);

  if (title.length < 2 || !["new", "used", "refurbished"].includes(condition) || !/^[0-9a-f-]{36}$/i.test(categoryId)) {
    redirect("/seller?product=invalid#seller-products");
  }

  const { data: seller } = await supabase
    .from("seller_profiles")
    .select("id,status")
    .maybeSingle();

  if (!seller || seller.status !== "approved") redirect("/seller?notice=not-approved");

  const { data: category } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (!category) redirect("/seller?product=invalid#seller-products");

  const { error } = await supabase.from("products").insert({
    seller_id: seller.id,
    created_by: user.id,
    category_id: category.id,
    title_ar: title,
    brand,
    sku,
    description,
    condition,
    status: "pending_review",
  });

  if (error) redirect("/seller?product=error#seller-products");
  revalidatePath("/seller");
  revalidatePath("/");
  redirect("/seller?product=submitted#seller-products");
}

export async function archiveSellerProduct(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller");

  const productId = value(formData, "product_id", 64);
  if (!/^[0-9a-f-]{36}$/i.test(productId)) redirect("/seller?product=invalid#seller-products");

  const { error } = await supabase
    .from("products")
    .update({ status: "archived", updated_at: new Date().toISOString() })
    .eq("id", productId)
    .eq("created_by", user.id);

  if (error) redirect("/seller?product=error#seller-products");
  revalidatePath("/seller");
  revalidatePath("/");
  redirect("/seller?product=archived#seller-products");
}
