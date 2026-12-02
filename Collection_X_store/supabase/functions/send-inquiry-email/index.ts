// Deploy: supabase functions deploy send-inquiry-email --no-verify-jwt
// Secrets: supabase secrets set RESEND_API_KEY=... OWNER_EMAIL=... FROM_EMAIL="Bag Shop <orders@yourdomain.com>"
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { inquiry_id } = await req.json()
    if (!inquiry_id) throw new Error('inquiry_id required')

    // Email content is read from the DB with the service role, never taken from the request body.
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: inq, error } = await db
      .from('inquiries').select('*, products(name, price)').eq('id', inquiry_id).single()
    if (error || !inq) throw new Error('Inquiry not found')
    if (Date.now() - new Date(inq.created_at).getTime() > 10 * 60 * 1000) throw new Error('Inquiry too old') // blocks replays

    const html = `
      <h2>New bag inquiry</h2>
      <p><b>Bag:</b> ${esc(inq.products?.name ?? 'Unknown')} ${inq.products ? `($${Number(inq.products.price).toFixed(2)})` : ''}</p>
      <p><b>Customer:</b> ${esc(inq.customer_name)}<br><b>Contact:</b> ${esc(inq.customer_contact)}<br><b>Quantity:</b> ${esc(inq.quantity)}</p>
      <p><b>Message:</b><br>${esc(inq.message).replace(/\n/g, '<br>')}</p>`

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('FROM_EMAIL'),
        to: [Deno.env.get('OWNER_EMAIL')],
        subject: `New inquiry: ${inq.products?.name ?? 'Bag'} from ${inq.customer_name}`,
        html,
        ...(inq.customer_contact.includes('@') ? { reply_to: inq.customer_contact } : {}),
      }),
    })
    if (!res.ok) throw new Error(`Resend error: ${await res.text()}`)
    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
})
