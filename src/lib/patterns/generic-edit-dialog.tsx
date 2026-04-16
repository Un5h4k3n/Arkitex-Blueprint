'use client';

import { ReactNode, useState, useEffect } from 'react';
import { useForm, FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z, ZodType } from 'zod';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

/**
 * Generic Edit Dialog Pattern
 *
 * This component provides a reusable pattern for creating edit dialogs
 * for any entity type (Company, Department, System, Stakeholder, etc.)
 *
 * Usage Example:
 * ```tsx
 * <GenericEditDialog
 *   title="Edit Department"
 *   description="Update the department information"
 *   item={department}
 *   open={open}
 *   onOpenChange={setOpen}
 *   schema={departmentSchema}
 *   onSubmit={handleUpdate}
 *   onSuccess={(updated) => setDepartment(updated)}
 * >
 *   {(form) => (
 *     <>
 *       <FormField control={form.control} name="name" ... />
 *       <FormField control={form.control} name="type" ... />
 *     </>
 *   )}
 * </GenericEditDialog>
 * ```
 */

interface GenericEditDialogProps<T extends FieldValues, TData = unknown> {
  /** Dialog title */
  title: string;
  /** Dialog description */
  description?: string;
  /** The item being edited (null if creating new) */
  item: TData | null;
  /** Dialog open state */
  open: boolean;
  /** Dialog open state change handler */
  onOpenChange: (open: boolean) => void;
  /** Zod schema for form validation */
  schema: ZodType<T>;
  /** Convert item data to form default values */
  getDefaultValues: (item: TData | null) => T;
  /** Submit handler - should return the updated item */
  onSubmit: (data: T, itemId?: string) => Promise<{ success: boolean; data?: TData; error?: string }>;
  /** Success callback with updated item */
  onSuccess?: (item: TData) => void;
  /** Render prop for form fields - receives form instance */
  children: (form: UseFormReturn<T>) => ReactNode;
  /** Custom submit button text */
  submitText?: string;
  /** Custom cancel button text */
  cancelText?: string;
  /** Whether to show loading state */
  isLoading?: boolean;
}

export function GenericEditDialog<T extends FieldValues, TData = unknown>({
  title,
  description,
  item,
  open,
  onOpenChange,
  schema,
  getDefaultValues,
  onSubmit,
  onSuccess,
  children,
  submitText = 'Save Changes',
  cancelText = 'Cancel',
  isLoading: externalIsLoading,
}: GenericEditDialogProps<T, TData>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isLoading = externalIsLoading || isSubmitting;

  const form = useForm<any>({
    resolver: zodResolver(schema as any),
    defaultValues: getDefaultValues(item),
  }) as unknown as UseFormReturn<T>;

  // Reset form when item changes
  useEffect(() => {
    if (item !== null) {
      form.reset(getDefaultValues(item));
    }
  }, [item, form, getDefaultValues]);

  const handleSubmit = async (data: T) => {
    setIsSubmitting(true);
    try {
      const itemId = item && typeof item === 'object' && 'id' in item ? (item as any).id : undefined;
      const result = await onSubmit(data, itemId);

      if (result.success && result.data) {
        toast.success(`${title} successful`);
        onSuccess?.(result.data);
        onOpenChange(false);
        form.reset();
      } else {
        toast.error(result.error || `Failed to ${title.toLowerCase()}`);
      }
    } catch (error) {
      console.error(`Error in ${title}:`, error);
      toast.error('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {children(form)}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                {cancelText}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : submitText}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Utility function to create a type-safe wrapper for GenericEditDialog
 * This helps reduce boilerplate when using the same dialog multiple times
 */
export function createEditDialog<T extends FieldValues, TData = unknown>(config: {
  title: string;
  description?: string;
  schema: ZodType<T>;
  getDefaultValues: (item: TData | null) => T;
}) {
  return function EditDialog(
    props: Omit<GenericEditDialogProps<T, TData>, 'title' | 'description' | 'schema' | 'getDefaultValues'>
  ) {
    return <GenericEditDialog {...config} {...props} />;
  };
}
