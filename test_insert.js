const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const { data, error } = await supabase
    .from('dynamic_forms')
    .insert({
      title: 'Test Form',
      description: 'A test form',
      schema: { id: 'test', title: 'Test Form', description: 'A test form', fields: [] },
      context_used: ['test']
    })
    .select('id')
    .single();
    
  if (error) {
    console.error('ERROR:', JSON.stringify(error, null, 2));
  } else {
    console.log('SUCCESS:', data);
  }
}

run();
