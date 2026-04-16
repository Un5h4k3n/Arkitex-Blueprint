import { createProjectAction } from './src/features/projects/actions/create-project';
import { saveDynamicFormAction } from './src/features/dynamic-forms/actions/save-form';

async function testFlow() {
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
  
  console.log('1. Saving Form...');
  const saveFormResult = await saveDynamicFormAction(schemaObj as any);
  console.log('saveFormResult', saveFormResult);

  if (saveFormResult.success && saveFormResult.data) {
     console.log('2. Creating project...');
     const createProjectResult = await createProjectAction({
        companyId: "a1cd70f0-3323-4416-83ca-3051fe4445cd", // Real company UUID? Let's just pass undefined if possible? No it needs uuid
        name: "Test Project",
        description: "Test Desc",
        formId: saveFormResult.data.id,
        formData: { field_1: "Answer" }
     });
     console.log('createProjectResult', createProjectResult);
  }
}

testFlow();
