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
  const partNumber = value(formData, "part_number", 120);
  const numberType = value(formData, "number_type", 24) || "oem";
  const vehicleMake = value(formData, "vehicle_make", 100);
  const vehicleModel = value(formData, "vehicle_model", 100);
  const yearStartRaw = value(formData, "year_start", 4);
  const yearEndRaw = value(formData, "year_end", 4);
  const phoneManufacturer = value(formData, "phone_manufacturer", 100);
  const phoneModel = value(formData, "phone_model", 100);
  const yearStart = yearStartRaw ? Number(yearStartRaw) : null;
  const yearEnd = yearEndRaw ? Number(yearEndRaw) : null;
  const priceInputs = [
    { currency_code: "YER", raw: value(formData, "price_yer", 32) },
    { currency_code: "USD", raw: value(formData, "price_usd", 32) },
    { currency_code: "SAR", raw: value(formData, "price_sar", 32) },
  ];
  const prices = priceInputs.filter((item) => item.raw !== "").map((item) => ({
    currency_code: item.currency_code,
    amount: Number(item.raw),
    is_active: true,
  }));
  const quantityRaw = value(formData, "quantity", 12) || "0";
  const quantity = Number(quantityRaw);

  const imageValue = formData.get("product_image");
  const productImage = imageValue instanceof File && imageValue.size > 0 ? imageValue : null;
  const productImageMime = productImage?.type.toLowerCase().split(";")[0] ?? "";
  const productImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
  const productImageMaxBytes = 4 * 1024 * 1024;
  if (
    (imageValue !== null && !(imageValue instanceof File)) ||
    (productImage && (!productImageTypes.has(productImageMime) || productImage.size > productImageMaxBytes))
  ) {
    redirect("/seller?product=invalid#seller-products");
  }

  if (title.length < 2 || !["new", "used", "refurbished"].includes(condition) ||
      !/^[0-9a-f-]{36}$/i.test(categoryId) ||
      (partNumber.length > 0 && !["oem", "manufacturer", "aftermarket", "cross_reference"].includes(numberType)) ||
      (!!vehicleMake !== !!vehicleModel) ||
      (!!phoneManufacturer !== !!phoneModel) ||
      (yearStart !== null && (!Number.isInteger(yearStart) || yearStart < 1900 || yearStart > 2200)) ||
      (yearEnd !== null && (!Number.isInteger(yearEnd) || yearEnd < 1900 || yearEnd > 2200)) ||
      (yearStart !== null && yearEnd !== null && yearStart > yearEnd) ||
      prices.some((item) => !Number.isFinite(item.amount) || item.amount <= 0 || item.amount > 999999999) ||
      !Number.isInteger(quantity) || quantity < 0 || quantity > 1000000) {
    redirect("/seller?product=invalid#seller-products");
  }

  const { data: seller } = await supabase
    .from("seller_profiles")
    .select("id,status")
    .maybeSingle();

  if (!seller || seller.status !== "approved") redirect("/seller?notice=not-approved");

  const { data: category } = await supabase
    .from("categories")
    .select("id,scope")
    .eq("id", categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (!category) redirect("/seller?product=invalid#seller-products");

  const { data: createdProduct, error } = await supabase.from("products").insert({
    seller_id: seller.id,
    created_by: user.id,
    category_id: category.id,
    title_ar: title,
    brand,
    sku,
    description,
    condition,
    status: "pending_review",
  }).select("id").single();

  if (error || !createdProduct) redirect("/seller?product=error#seller-products");

  let productImageUploadFailed = false;
  if (productImage) {
    const extension = productImageMime === "image/jpeg" ? "jpg" : productImageMime === "image/png" ? "png" : "webp";
    const storagePath = `${user.id}/${createdProduct.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(storagePath, productImage, { contentType: productImageMime, cacheControl: "3600", upsert: false });

    if (uploadError) {
      productImageUploadFailed = true;
    } else {
      const { data: publicImage } = supabase.storage.from("product-images").getPublicUrl(storagePath);
      const { error: imageUpdateError } = await supabase.from("products")
        .update({ image_url: publicImage.publicUrl })
        .eq("id", createdProduct.id)
        .eq("created_by", user.id);
      if (imageUpdateError) {
        await supabase.storage.from("product-images").remove([storagePath]);
        productImageUploadFailed = true;
      }
    }
  }

  // Save currency-specific prices and stock while the product remains pending review.
  if (prices.length) {
    const { error: priceError } = await supabase.from("product_prices").insert(
      prices.map((price) => ({ ...price, product_id: createdProduct.id }))
    );
    if (priceError) {
      await supabase.from("products").update({ status: "draft" }).eq("id", createdProduct.id).eq("created_by", user.id);
      redirect("/seller?product=error#seller-products");
    }
  }

  const { error: stockError } = await supabase.from("inventory_levels").insert({
    product_id: createdProduct.id,
    location_code: "default",
    quantity,
    reserved_quantity: 0,
  });
  if (stockError) {
    await supabase.from("products").update({ status: "draft" }).eq("id", createdProduct.id).eq("created_by", user.id);
    redirect("/seller?product=error#seller-products");
  }

  const detailWrites = [];
  if (partNumber) {
    detailWrites.push(supabase.from("product_part_numbers").insert({
      product_id: createdProduct.id, part_number: partNumber, normalized_part_number: partNumber.toUpperCase().replace(/[^A-Z0-9]/g, ""), number_type: numberType,
    }));
  }
  if (category.scope === "automotive" && vehicleMake && vehicleModel) {
    detailWrites.push(supabase.from("vehicle_fitments").insert({
      product_id: createdProduct.id, make: vehicleMake, model: vehicleModel, year_start: yearStart, year_end: yearEnd,
    }));
  }
  if (category.scope === "phones" && phoneManufacturer && phoneModel) {
    detailWrites.push(supabase.from("phone_compatibilities").insert({
      product_id: createdProduct.id, manufacturer: phoneManufacturer, model: phoneModel,
    }));
  }
  if (detailWrites.length) {
    const detailResults = await Promise.all(detailWrites);
    if (detailResults.some((result) => result.error)) {
      await supabase.from("products").update({ status: "draft" }).eq("id", createdProduct.id).eq("created_by", user.id);
      redirect("/seller?product=error#seller-products");
    }
  }
  revalidatePath("/seller");
  revalidatePath("/");
  redirect(productImageUploadFailed
    ? "/seller?product=submitted-image-error#seller-products"
    : "/seller?product=submitted#seller-products");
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


export async function createSourcingQuote(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller");

  const requestId = value(formData, "request_id", 64);
  const amountRaw = value(formData, "amount", 32);
  const currency = value(formData, "currency_code", 3).toUpperCase();
  const quantityRaw = value(formData, "quantity_available", 10);
  const notes = value(formData, "notes", 800) || null;
  const validUntilRaw = value(formData, "valid_until", 40);
  const amount = Number(amountRaw);
  const quantity = Number(quantityRaw);
  const validCurrencies = ["YER", "USD", "SAR"];

  if (!/^[0-9a-f-]{36}$/i.test(requestId) ||
      !Number.isFinite(amount) || amount <= 0 || amount > 999999999 ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 100000 ||
      !validCurrencies.includes(currency)) {
    redirect("/seller?quote=invalid#seller-quotes");
  }

  let validUntil: string | null = null;
  if (validUntilRaw) {
    const parsed = new Date(validUntilRaw);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      redirect("/seller?quote=invalid#seller-quotes");
    }
    validUntil = parsed.toISOString();
  }

  const { data: seller, error: sellerError } = await supabase
    .from("seller_profiles")
    .select("id,status")
    .maybeSingle();
  if (sellerError || !seller || seller.status !== "approved") {
    redirect("/seller?notice=not-approved");
  }

  const { data: request, error: requestError } = await supabase
    .from("sourcing_requests")
    .select("id")
    .eq("id", requestId)
    .in("status", ["submitted", "reviewing", "quoted"])
    .maybeSingle();
  if (requestError || !request) redirect("/seller?quote=unavailable#seller-quotes");

  const { error } = await supabase.from("sourcing_quotes").insert({
    request_id: requestId,
    seller_id: seller.id,
    product_id: null,
    amount,
    currency_code: currency,
    quantity_available: quantity,
    notes,
    valid_until: validUntil,
    status: "quoted",
  });
  if (error) redirect("/seller?quote=error#seller-quotes");

  revalidatePath("/seller");
  revalidatePath("/admin");
  revalidatePath("/account");
  redirect("/seller?quote=submitted#seller-quotes");
}


export async function updateSellerOrderStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/seller");

  const orderId = value(formData, "order_id", 36);
  const status = value(formData, "status", 24);
  if (!/^[0-9a-f-]{36}$/i.test(orderId) ||
      !["confirmed", "processing", "shipped", "delivered"].includes(status)) {
    redirect("/seller?order=invalid#seller-orders");
  }

  const { error } = await supabase.rpc("seller_update_order_status", {
    p_order_id: orderId,
    p_new_status: status,
  });
  if (error) {
    const code = error.message.includes("invalid_order_transition") ? "transition" :
      error.message.includes("seller_order_not_found") ? "forbidden" : "error";
    redirect(`/seller?order=${code}#seller-orders`);
  }

  revalidatePath("/seller");
  revalidatePath("/account");
  revalidatePath("/admin/operations");
  redirect("/seller?order=updated#seller-orders");
}
