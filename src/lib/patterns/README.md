# Reusable UI Patterns

This directory contains reusable patterns for common UI workflows across the application.

## GenericEditDialog

A fully type-safe, reusable dialog component for editing any entity type.

### Features

- **Type-safe**: Full TypeScript support with generics
- **Zod validation**: Built-in form validation with Zod schemas
- **React Hook Form**: Automatic form state management
- **Toast notifications**: Success/error feedback
- **Loading states**: Automatic handling of submission states
- **Flexible rendering**: Render prop pattern for custom form fields

### Basic Usage

```tsx
import { GenericEditDialog } from '@/lib/patterns/generic-edit-dialog';
import { z } from 'zod';

// Define your schema
const departmentSchema = z.object({
  name: z.string().min(2),
  type: z.enum(['department', 'division', 'unit', 'team']),
  headcount: z.number().optional(),
});

type DepartmentFormData = z.infer<typeof departmentSchema>;

// Use in component
function DepartmentManager() {
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleUpdate = async (data: DepartmentFormData, itemId?: string) => {
    return await updateDepartmentAction(itemId!, data);
  };

  return (
    <GenericEditDialog<DepartmentFormData, Department>
      title="Edit Department"
      description="Update the department information"
      item={editingDept}
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      schema={departmentSchema}
      getDefaultValues={(dept) => ({
        name: dept?.name || '',
        type: dept?.type || 'department',
        headcount: dept?.headcount,
      })}
      onSubmit={handleUpdate}
      onSuccess={(updated) => {
        // Update local state
        setEditingDept(updated);
      }}
    >
      {(form) => (
        <>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="department">Department</SelectItem>
                    <SelectItem value="division">Division</SelectItem>
                    <SelectItem value="unit">Unit</SelectItem>
                    <SelectItem value="team">Team</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      )}
    </GenericEditDialog>
  );
}
```

### Advanced Usage: Creating Reusable Wrappers

For entities that are edited frequently, you can create a reusable wrapper:

```tsx
import { createEditDialog } from '@/lib/patterns/generic-edit-dialog';
import { companyEditSchema, type CompanyFormData, type Company } from './types';

// Create a typed wrapper
export const CompanyEditDialog = createEditDialog<CompanyFormData, Company>({
  title: 'Edit Company',
  description: 'Update the company information',
  schema: companyEditSchema,
  getDefaultValues: (company) => ({
    name: company?.name || '',
    domain: company?.domain || '',
    industry: company?.industry || '',
    size: company?.size || '',
    location: company?.location || '',
  }),
});

// Now use it with reduced boilerplate
<CompanyEditDialog
  item={company}
  open={open}
  onOpenChange={setOpen}
  onSubmit={updateCompanyAction}
  onSuccess={setCompany}
>
  {(form) => (
    <FormField control={form.control} name="name" ... />
  )}
</CompanyEditDialog>
```

### Integration with Server Actions

The pattern works seamlessly with Next.js server actions:

```tsx
// Server action
export async function updateSystemAction(
  systemId: string,
  updates: SystemUpdate
): Promise<{ success: boolean; data?: System; error?: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('systems')
      .update(updates)
      .eq('id', systemId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, error: 'Failed to update system' };
  }
}

// Use directly with GenericEditDialog
<GenericEditDialog
  onSubmit={(data, id) => updateSystemAction(id!, data)}
  ...
/>
```

### Key Props

| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | Dialog title |
| `description` | `string?` | Optional description text |
| `item` | `TData \| null` | The item being edited (null if creating) |
| `open` | `boolean` | Dialog open state |
| `onOpenChange` | `(open: boolean) => void` | Open state handler |
| `schema` | `ZodType<T>` | Zod validation schema |
| `getDefaultValues` | `(item: TData \| null) => T` | Function to extract form defaults |
| `onSubmit` | `(data: T, id?: string) => Promise<Result>` | Async submit handler |
| `onSuccess` | `(item: TData) => void` | Success callback |
| `children` | `(form: UseFormReturn<T>) => ReactNode` | Render prop for form fields |
| `submitText` | `string?` | Custom submit button text (default: "Save Changes") |
| `cancelText` | `string?` | Custom cancel button text (default: "Cancel") |

### Benefits

1. **Consistency**: All edit dialogs have the same UX and behavior
2. **Type Safety**: Full TypeScript inference and validation
3. **Less Code**: Reduce boilerplate by ~70%
4. **Maintainability**: Fix bugs in one place, benefits all dialogs
5. **Testability**: Easier to test with consistent interface
6. **Flexibility**: Render prop allows custom form layouts

### Examples in Codebase

- `src/features/companies/components/company-edit-dialog.tsx` - Company editing
- `src/features/departments/components/department-form-dialog.tsx` - Department editing (can be refactored)
- `src/features/systems/components/system-form-dialog.tsx` - System editing (can be refactored)
- `src/features/stakeholders/components/stakeholder-form-dialog.tsx` - Stakeholder editing (can be refactored)

### Migration Guide

To migrate existing dialogs to use this pattern:

1. Extract your Zod schema
2. Create a `getDefaultValues` function
3. Replace dialog boilerplate with `GenericEditDialog`
4. Move form fields into the render prop
5. Update submit handler to match the signature

Before:
```tsx
// ~150 lines of boilerplate
const [isSubmitting, setIsSubmitting] = useState(false);
const form = useForm({ ... });
const onSubmit = async (data) => { ... };
return <Dialog><Form>...</Form></Dialog>
```

After:
```tsx
// ~50 lines
return (
  <GenericEditDialog
    schema={schema}
    onSubmit={updateAction}
    getDefaultValues={...}
  >
    {(form) => <FormField ... />}
  </GenericEditDialog>
);
```
