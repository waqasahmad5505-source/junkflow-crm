import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();
const supabase = createClient(process.env.VITE_SUPABASE_URL || '', process.env.VITE_SUPABASE_ANON_KEY || '');
async function run() {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', '91a78fb8-db3f-4df4-8d9e-13c588ef111b').single();
  console.log("Profiles error code:", error?.code);
}
run();
