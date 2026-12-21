"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import type { Database } from "@/src/types/database";

const clean = (value: FormDataEntryValue | null, max = 180) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const audioTypes = new Set(["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/wav", "audio/x-wav"]);

function fileExtension(mimeType: string) {
  return ({
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg",
    "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
  } as Record<string, string>)[mimeType] ?? "bin";
}

export async function submitSourcingRequest(formData: FormData) {
  const scope = clean(formData.get("scope"), 20);
  const partName = clean(formData.get("part_name"), 160);
  const partNumber = clean(formData.get("part_number"), 100) || null;
  const description = clean(formData.get("description"), 1200) || null;
  const city = clean(formData.get("city"), 100) || "Aden";
  const contactName = clean(formData.get("contact_name"), 100) || null;
  const phone = clean(formData.get("phone_e164"), 24).replace(/[\\s()-]/g, "");
  const email = clean(formData.get("contact_email"), 254) || null;
  const vehicleMake = clean(formData.get("vehicle_make"), 80) || null;
  const vehicleModel = clean(formData.get("vehicle_model"), 80) || null;
  const vehicleYearRaw = clean(formData.get("vehicle_year"), 4);
  const phoneManufacturer = clean(formData.get("phone_manufacturer"), 80) || null;
  const phoneModel = clean(formData.get("phone_model"), 100) || null;
  const additionalCategoryDetails = scope !== "automotive" && scope !== "phones"
    ? [vehicleMake && "الشركة / الماركة: " + vehicleMake, vehicleModel && "الموديل / الطراز: " + vehicleModel].filter(Boolean).join(" · ")
    : "";
  const requestDescription = [description, additionalCategoryDetails].filter(Boolean).join("\\n").slice(0, 1200) || null;

  const imageValue = formData.get("part_image");
  const audioValue = formData.get("part_audio");
  const imageFile = imageValue instanceof File && imageValue.size > 0 ? imageValue : null;
  const audioFile = audioValue instanceof File && audioValue.size > 0 ? audioValue : null;
  const imageMime = imageFile?.type.toLowerCase().split(";")[0] ?? "";
  const audioMime = audioFile?.type.toLowerCase().split(";")[0] ?? "";

  if (
    (imageValue !== null && typeof imageValue === "string" && imageValue.length > 0) ||
    (audioValue !== null && typeof audioValue === "string" && audioValue.length > 0) ||
    (imageFile && (!imageTypes.has(imageMime) || imageFile.size > MAX_IMAGE_BYTES)) ||
    (audioFile && (!audioTypes.has(audioMime) || audioFile.size > MAX_AUDIO_BYTES))
  ) {
    redirect("/account?request=attachment-invalid#request-form");
  }

  if (["automotive", "phones", "equipment", "engineering", "surplus"].indexOf(scope) === -1 || partName.length < 2 || !/^\\+?[0-9]{7,18}$/.test(phone)) {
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

  const media = [
    ...(imageFile ? [{ file: imageFile, kind: "image" as const, mimeType: imageMime }] : []),
    ...(audioFile ? [{ file: audioFile, kind: "audio" as const, mimeType: audioMime }] : []),
  ];
  const uploadedPaths: string[] = [];
  const attachmentRows: Database["public"]["Tables"]["sourcing_request_attachments"]["Insert"][] = [];

  for (const item of media) {
    const storagePath = `${user.id}/${request.id}/${crypto.randomUUID()}.${fileExtension(item.mimeType)}`;
    const { error: uploadError } = await supabase.storage
      .from("sourcing-attachments")
      .upload(storagePath, item.file, { contentType: item.mimeType, cacheControl: "3600", upsert: false });

    if (uploadError) {
      if (uploadedPaths.length) await supabase.storage.from("sourcing-attachments").remove(uploadedPaths);
      redirect("/account?request=attachment-error#request-form");
    }

    uploadedPaths.push(storagePath);
    attachmentRows.push({
      request_id: request.id,
      owner_user_id: user.id,
      kind: item.kind,
      storage_path: storagePath,
      mime_type: item.mimeType,
      file_size_bytes: item.file.size,
    });
  }

  if (attachmentRows.length) {
    const { error: attachmentError } = await supabase.from("sourcing_request_attachments").insert(attachmentRows);
    if (attachmentError) {
      await supabase.storage.from("sourcing-attachments").remove(uploadedPaths);
      redirect("/account?request=attachment-error#request-form");
    }
  }

  revalidatePath("/account");
  revalidatePath("/seller");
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
