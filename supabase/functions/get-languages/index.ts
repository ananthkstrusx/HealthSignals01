
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getRequestCorsHeaders, handleCorsPreflightRequest } from '../_shared/applySecureCors.ts';

serve(async (req) => {
  // SECURITY FIX: Handle CORS with secure validation
  const corsPreflightResponse = handleCorsPreflightRequest(req);
  if (corsPreflightResponse) return corsPreflightResponse;
  
  const corsHeaders = getRequestCorsHeaders(req);

  try {
    // Get the region from the query string
    const url = new URL(req.url);
    const region = url.searchParams.get("region");
    
    if (!region) {
      return new Response(
        JSON.stringify({ error: "Region parameter is required" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        }
      );
    }

    // Create a Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") as string;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Call the get_region_languages function
    const { data, error } = await supabase.rpc("get_region_languages", {
      region_name: region,
    });

    if (error) {
      throw error;
    }

    // Get the full language data including native names
    const { data: languagesData, error: languagesError } = await supabase
      .from("language_mappings")
      .select("*")
      .in(
        "code",
        data.map((lang: { code: string }) => lang.code)
      );

    if (languagesError) {
      throw languagesError;
    }

    // Return the language data
    return new Response(
      JSON.stringify({ data: languagesData }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error:", error);

    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
