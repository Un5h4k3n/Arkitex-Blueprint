import 'dotenv/config';
import { generateStakeholderForm2 } from './src/features/stakeholders/services/stakeholder-form2-generator';

async function test() {
  console.log('Starting...');
  try {
    const res = await generateStakeholderForm2(
      { name: 'James', role: 'CTO' },
      { pain_points: 'Everything is slow' }
    );
    console.log('Success:', res);
  } catch(e) {
    console.error('Error:', e);
  }
}
test();
