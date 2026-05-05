
/**
 * This script uploads the initial logo from local/public to Supabase Storage, then saves the URL.
 * Should be run from a React component, Next.js API route, or function with Supabase privileges.
 */
import { uploadLogo, saveLogoUrl } from "@/utils/siteBranding";

// This import points to the static file from the Lovable upload (simulate user file upload)
// NOTE: For a real user upload replace this with a file input handling routine
export async function uploadInitialLogo() {
  // The user upload filename (from Lovable) is:
  const logoFileName = "ba573f08-94d3-4ab3-b3ed-eff8a29761f5.png";
  // The URL will be relative to the public/ directory:
  const fileUrl = `/lovable-uploads/${logoFileName}`;

  // Fetch the file as a blob
  const fetched = await fetch(fileUrl);
  if (!fetched.ok) throw new Error("Could not fetch uploaded logo file");
  const blob = await fetched.blob();
  const file = new File([blob], logoFileName, { type: blob.type });

  // Upload to Supabase Storage
  const publicUrl = await uploadLogo(file);
  if (!publicUrl) throw new Error("Upload failed");

  // Save the URL to the DB
  await saveLogoUrl(publicUrl);

  return publicUrl;
}
