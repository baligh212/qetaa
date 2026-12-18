"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/src/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/admin");
  const { data: allowed, error } = await supabase.rpc("is_platform_admin");
  if (error || allowed !== true) redirect("/account?notice=forbidden");
  return supabase;
}

const validId = (value: FormDataEntryValue | null) =>
  typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);

export async function reviewSeller(formData: FormData) {
  const supabase = await requireAdmin();
  const id = formData.get("seller_id");
  const status = formData.get("status");
  if (!validId(id) || !["approved", "rejected", "suspended"].includes(String(status))) {
    redirect("/admin?error=invalid");
  }
  const { error } = await supabase.from("seller_profiles")
    .update({ status: String(status), updated_at: new Date().toISOString() })
    .eq("id", String(id));
  if (error) redirect("/admin?error=save");
  revalidatePath("/admin");
  revalidatePath("/seller");
  redirect("/admin?notice=seller-updated");
}

export async function reviewProduct(formData: FormData) {
  const supabase = await requireAdmin();
  const id = formData.get("product_id");
  const status = formData.get("status");
  if (!validId(id) || !["active", "rejected"].includes(String(status))) {
    redirect("/admin?error=invalid");
  }
  if (status === "active") {
    const { data: product, error: lookupError } = await supabase.from("products")
      .select("seller_id").eq("id", String(id)).maybeSingle();
    if (lookupError || !product?.seller_id) redirect("/admin?error=seller-not-approved");
    const { data: seller, error: sellerError } = await supabase.from("seller_profiles")
      .select("status").eq("id", product.seller_id).maybeSingle();
    if (sellerError || seller?.status !== "approved") redirect("/admin?error=seller-not-approved");
  }
  const { error } = await supabase.from("products")
    .update({ status: String(status), updated_at: new Date().toISOString() })
    .eq("id", String(id)).eq("status", "pending_review");
  if (error) redirect("/admin?error=save");
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin?notice=product-updated");
}


export async function updateSourcingRequest(formData: FormData) {
  const supabase = await requireAdmin();
  const id = formData.get("request_id");
  const status = formData.get("status");
  const allowed = ["reviewing", "quoted", "accepted", "unavailable", "closed"];
  if (!validId(id) || !allowed.includes(String(status))) redirect("/admin?error=invalid");
  const { error } = await supabase.from("sourcing_requests")
    .update({ status: String(status), updated_at: new Date().toISOString() })
    .eq("id", String(id));
  if (error) redirect("/admin?error=save");
  revalidatePath("/admin");
  redirect("/admin?notice=request-updated");
}

export async function toggleCategory(formData: FormData) {
  const supabase = await requireAdmin();
  const id = formData.get("category_id");
  const active = formData.get("is_active");
  if (!validId(id) || !["true", "false"].includes(String(active))) redirect("/admin?error=invalid");
  const { error } = await supabase.from("categories")
    .update({ is_active: active === "true" })
    .eq("id", String(id));
  if (error) redirect("/admin?error=save");
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin?notice=category-updated");
}
