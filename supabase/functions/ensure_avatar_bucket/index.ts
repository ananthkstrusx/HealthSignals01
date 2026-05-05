
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    // Create a Supabase client with the service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    console.log("Checking if user-avatars bucket exists...")

    // Check if bucket exists
    const { data: buckets, error: listError } = await supabaseClient.storage.listBuckets()
    
    if (listError) {
      console.error("Error listing buckets:", listError)
      throw listError
    }

    const bucketExists = buckets?.some(bucket => bucket.name === 'user-avatars')
    
    if (!bucketExists) {
      console.log("Creating user-avatars bucket...")
      
      // Create the bucket
      const { error: createError } = await supabaseClient.storage.createBucket('user-avatars', {
        public: true,
        fileSizeLimit: 5242880 // 5MB
      })

      if (createError && !createError.message.includes('already exists')) {
        console.error("Error creating bucket:", createError)
        throw createError
      }

      console.log("user-avatars bucket created successfully")
    } else {
      console.log("user-avatars bucket already exists")
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User avatars storage bucket is ready',
        bucketExists: bucketExists
      }),
      { 
        status: 200, 
        headers: { 'Content-Type': 'application/json' } 
      }
    )
  } catch (error) {
    console.error("Function error:", error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : String(error) 
      }),
      { 
        status: 500, 
        headers: { 'Content-Type': 'application/json' } 
      }
    )
  }
})
