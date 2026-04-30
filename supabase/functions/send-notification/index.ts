import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

serve(async (req) => {
  try {
    const { user_id, title, body, data } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Get user's push tokens
    const { data: tokens, error: tokenError } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', user_id)

    if (tokenError) throw tokenError

    if (!tokens || tokens.length === 0) {
      console.log(`No push tokens found for user ${user_id}`)
      return new Response(JSON.stringify({ success: true, message: 'No tokens found' }), { status: 200 })
    }

    // 2. Prepare messages for Expo
    const messages = tokens.map((t: any) => ({
      to: t.token,
      sound: 'default',
      title,
      body,
      data: data || {},
    }))

    // 3. Send to Expo
    const expoResponse = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    })

    const expoResult = await expoResponse.json()
    console.log('Expo response:', expoResult)

    // 4. Log notification in database
    await supabase.rpc('log_notification', {
      p_user_id: user_id,
      p_title: title,
      p_body: body,
      p_data: data || {}
    })

    return new Response(JSON.stringify({ success: true, expo: expoResult }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error: any) {
    console.error('Error sending notification:', error)
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
