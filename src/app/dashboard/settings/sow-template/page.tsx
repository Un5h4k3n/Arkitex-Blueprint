import { getActiveSowTemplate } from './actions';
import { TemplateUploader } from './TemplateUploader';

export const metadata = {
  title: 'SOW Templates | Arkitex Blueprint',
};

export default async function SowTemplateSettingsPage() {
  const { template } = await getActiveSowTemplate();

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 border-b pb-4 mb-2">Statement of Work Templates</h1>
        <p className="text-muted-foreground text-lg">Manage the controlled Word template for SOW generation.</p>
      </div>

      <TemplateUploader activeTemplate={template} />
    </div>
  );
}
