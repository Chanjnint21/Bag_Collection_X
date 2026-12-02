import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Create a .env file (see .env.example) and restart `npm run dev`.')

// Placeholders keep the app rendering so the storefront can show its own error message.
export const supabase = createClient(url || 'http://localhost', key || 'missing-key')
export const IMAGE_BUCKET = 'bag-images'
