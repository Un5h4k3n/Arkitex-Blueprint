import { createAdminClient } from './src/lib/supabase/admin';

async function testSave() {
  const supabase = createAdminClient();
  const schemaObj = {
    id: "random-uuid-1234",
    title: "Test generated title",
    description: "test desc",
    fields: [
      {
        id: "field_1",
        label: "Question",
        type: "text",
        required: true,
      }
    ],
    contextUsed: ["A", "B"]
  };
  
  console.log('Inserting...');
  try {
     const { data, error } = await supabase
      .from('dynamic_forms')
      .insert({
        title: schemaObj.title,
        description: schemaObj.description,
        schema: schemaObj, // Store full JSON
        context_used: schemaObj.contextUsed,
      } as any)
      .select('id')
      .single();

     console.log('Error:', error);
     console.log('Data:', data);
  } catch (err) {
      console.error(err);
  }
}

testSave();
