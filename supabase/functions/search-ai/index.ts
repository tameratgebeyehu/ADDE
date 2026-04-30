import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    const { query, order_id } = await req.json()
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. If order_id is provided, this is a mediation request
    if (order_id) {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          buyer:profiles!orders_buyer_id_fkey(display_name),
          seller:stores!orders_store_id_fkey(name),
          tracking:order_tracking_logs(*)
        `)
        .eq('id', order_id)
        .single()

      if (orderError) throw orderError

      // Logic: Simple rule-based mediation + placeholder for LLM
      let advice = ""
      if (order.status === 'shipped') {
        const lastUpdate = order.tracking?.[0]?.created_at
        advice = `I see your order was shipped on ${new Date(lastUpdate).toLocaleDateString()}. Based on typical delivery times to your region, it should arrive in 1-2 days. Would you like to wait a bit longer or message the seller directly?`
      } else if (order.status === 'confirmed') {
        advice = "The seller has confirmed your order and is currently preparing it for shipment. Usually, this takes 24 hours. I'll notify you as soon as the courier picks it up!"
      } else {
        advice = "I'm looking into this order. It seems to be in the " + order.status + " stage. Let me know exactly what the issue is, and I can help you resolve it."
      }

      return new Response(JSON.stringify({ 
        message: advice,
        role: 'ai'
      }), { headers: { "Content-Type": "application/json" } })
    }

    // 2. Otherwise, perform Semantic Product Search
    // In a real app, you'd generate an embedding for the query using OpenAI/HuggingFace
    // For this demo, we'll do a simple keyword search + partial vector simulation
    const { data: products, error: searchError } = await supabase
      .from('products')
      .select('*')
      .ilike('title', `%${query}%`)
      .limit(5)

    if (searchError) throw searchError

    return new Response(JSON.stringify({ 
      message: products.length > 0 ? `I found ${products.length} items that match your request:` : "I couldn't find exactly that, but here are some popular alternatives:",
      products: products,
      role: 'ai'
    }), { headers: { "Content-Type": "application/json" } })

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
