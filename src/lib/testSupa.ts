import { supabase } from './supabase';

async function test() {
  const { data, error } = await supabase.from('leads').select('*').limit(1);
  console.log("LEADS:", data);
  if (error) console.error("ERROR:", error);
}

test();
