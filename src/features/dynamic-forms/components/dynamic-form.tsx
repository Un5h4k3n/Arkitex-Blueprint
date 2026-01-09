'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface DynamicFormProps {
  schema: DynamicFormSchema;
  onSubmit: (data: any) => Promise<void>;
  isSubmitting?: boolean;
}

export function DynamicForm({ schema, onSubmit, isSubmitting = false }: DynamicFormProps) {
  // 1. Generate Zod Schema from Dynamic Fields
  const generateZodSchema = (fields: DynamicField[]) => {
    const shape: Record<string, any> = {};

    fields.forEach((field) => {
      let validator: any;

      switch (field.type) {
        case 'text':
        case 'textarea':
        case 'select':
          validator = z.string();
          break;
        case 'multiselect':
          validator = z.array(z.string());
          break;
        case 'scale':
          validator = z.coerce.number();
          if (field.min) validator = validator.min(field.min);
          if (field.max) validator = validator.max(field.max);
          break;
        case 'boolean':
          validator = z.boolean();
          break;
        case 'date':
          validator = z.date();
          break;
        default:
          validator = z.string();
      }

      if (!field.required) {
        validator = validator.optional();
      } else {
         // Add custom error messages for required fields if needed
         if (field.type === 'text' || field.type === 'textarea') {
            validator = validator.min(1, 'This field is required');
         }
      }

      shape[field.id] = validator;
    });

    return z.object(shape);
  };

  const zodSchema = generateZodSchema(schema.fields);
  type FormData = z.infer<typeof zodSchema>;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(zodSchema),
    defaultValues: schema.fields.reduce((acc, field) => {
        if (field.defaultValue) acc[field.id] = field.defaultValue;
        return acc;
    }, {} as any)
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold">{schema.title}</h2>
        <p className="text-sm text-muted-foreground">{schema.description}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {schema.fields.map((field) => (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id} className="flex items-center gap-1">
                {field.label}
                {field.required && <span className="text-destructive">*</span>}
            </Label>
            
            {field.description && (
                <p className="text-xs text-muted-foreground">{field.description}</p>
            )}

            {/* Render Input based on type */}
            {field.type === 'text' && (
              <Input
                id={field.id}
                placeholder={field.placeholder}
                {...register(field.id)}
                className={errors[field.id] ? 'border-destructive' : ''}
              />
            )}

            {field.type === 'textarea' && (
              <Textarea
                id={field.id}
                placeholder={field.placeholder}
                {...register(field.id)}
                className={errors[field.id] ? 'border-destructive' : ''}
              />
            )}

            {field.type === 'select' && field.options && (
              <Select onValueChange={(val) => setValue(field.id, val)}>
                <SelectTrigger className={errors[field.id] ? 'border-destructive' : ''}>
                  <SelectValue placeholder={field.placeholder || 'Select an option'} />
                </SelectTrigger>
                <SelectContent>
                  {field.options.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            
            {field.type === 'scale' && (
                 <Input
                    type="number"
                    id={field.id}
                    min={field.min}
                    max={field.max}
                    placeholder={field.placeholder}
                    {...register(field.id)}
                    className={errors[field.id] ? 'border-destructive' : ''}
                  />
            )}

            {/* Error Message */}
            {errors[field.id] && (
              <p className="text-xs font-medium text-destructive">
                {errors[field.id]?.message as string}
              </p>
            )}
          </div>
        ))}

        <div className="pt-4">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save & Continue
          </Button>
        </div>
      </form>
    </div>
  );
}
