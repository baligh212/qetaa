"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import type { Database } from "@/src/types/database";

const clean = (value: FormDataEntryValue | null, max = 180) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function submitSourcingRequest(formData: FormData) {
  const scope = clean(formData.get("scope"), 20);
  const partName = clean(formData.get("part_name"), 160);
  const partNumber = clean(formData.get("part_number"), 100) || null;
  const description = clean(formData.get("description"), 1200) || null;
  const city = clean(formData.get("city"), 100) || "Aden";
  const contactName = clean(formData.get("contact_name"), 100) || null;
  const phone = clean(formData.get("phone_e164"), 24).replace(/[\s()-]/g, "");
  const email = clean(formData.get("contact_email"), 254) || null;
  const vehicleMake = clean(formData.get("vehicle_make"), 80) || null;
  const vehicleModel = clean(formData.get("vehicle_model"), 80) || null;
  const vehicleYearRaw = clean(formData.get("vehicle_year"), 4);
  const phoneManufacturer = clean(formData.get("phone_manufacturer"), 80) || null;
  const phoneModel = clean(formData.get("phone_model"), 100) || null;
  const additionalCategoryDetails = scope !== "automotive" && scope !== "phones"
    ? [vehicleMake && "الشركة / الماركة: " + vehicleMake, vehicleModel && "الموديل / الطراز: " + vehicleModel].filter(Boolean).join(" · ")
    : "";
  const requestDescription = [description, additionalCategoryDetails].filter(Boolean).join("\n").slice(0, 1200) || null;

  if (!["automotive", "phones", "equipment", "engineering", "surplus"].includes(scope) || partName.length < 2 || !/^\+?[0-9]{7,18}$/.test(phone)) {
    redirect("/account?request=invalid#request-form");
  }
  const vehicleYear = vehicleYearRaw ? Number(vehicleYearRaw) : null;
  if (vehicleYear !== null && (!Number.isInteger(vehicleYear) || vehicleYear < 1900 || vehicleYear > 2200)) {
    redirect("/account?request=invalid#request-form");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/account");

  const payload: Database["public"]["Tables"]["sourcing_requests"]["Insert"] = {
    customer_id: user.id,
    scope,
    part_name: partName,
    part_number: partNumber,
    description: requestDescription,
    city,
    vehicle_make: scope === "automotive" ? vehicleMake : null,
    vehicle_model: scope === "automotive" ? vehicleModel : null,
    vehicle_year: scope === "automotive" ? vehicleYear : null,
    phone_manufacturer: scope === "phones" ? phoneManufacturer : null,
    phone_model: scope === "phones" ? phoneModel : null,
  };

  const { data: request, error: requestError } = await supabase
    .from("sourcing_requests")
    .insert(payload)
    .select("id")
    .single();

  if (requestError || !request) redirect("/account?request=error#request-form");

  const { error: contactError } = await supabase.from("sourcing_request_contacts").insert({
    request_id: request.id,
    contact_name: contactName,
    phone_e164: phone,
    email,
  });

  if (contactError) redirect("/account?request=contact-error#request-form");

  revalidatePath("/account");
  redirect("/account?request=submitted#request-form");
}


export async function acceptSourcingQuote(formData: FormData) {
  const quoteId = clean(formData.get("quote_id"), 36);
  if (!/^[0-9a-f-]{36}$/i.test(quoteId)) {
    redirect("/account?quote=invalid#sourcing-requests");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/account");

  const { error } = await supabase.rpc("accept_sourcing_quote", { p_quote_id: quoteId });
  if (error) {
    const code = error.message.includes("quote_unavailable") ? "unavailable" :
      error.message.includes("quote_not_found") ? "invalid" : "error";
    redirect(`/account?quote=${code}#sourcing-requests`);
  }

  revalidatePath("/account");
  revalidatePath("/seller");
  revalidatePath("/admin");
  redirect("/account?quote=accepted#sourcing-requests");
}
