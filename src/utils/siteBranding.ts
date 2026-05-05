
import { supabase } from "@/integrations/supabase/client";

/**
 * Get the URL for the current site logo from the branding table.
 */
export async function getSiteLogoUrl(): Promise<string | null> {
  // Try to get the most recent logo_url
  const { data, error } = await supabase
    .from("site_branding")
    .select("logo_url")
    .order("uploaded_at", { ascending: false })
    .limit(1)
    .single();

  if (error || !data) return null;
  return data.logo_url;
}

/**
 * Upload a new logo image to Supabase Storage, return its public URL.
 */
export async function uploadLogo(file: File): Promise<string | null> {
  const fileName = `${Date.now()}-${file.name}`;
  const { data, error } = await supabase.storage
    .from("forecura-logos")
    .upload(fileName, file, { upsert: true });

  if (error || !data) return null;

  // Get the public URL for this file
  const { data: urlData } = supabase.storage
    .from("forecura-logos")
    .getPublicUrl(fileName);

  return urlData?.publicUrl || null;
}

/**
 * Save logo URL reference to the branding table.
 */
export async function saveLogoUrl(logoUrl: string) {
  await supabase.from("site_branding").insert({ logo_url: logoUrl });
}
