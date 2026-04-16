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
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Loader2, X, Wand2, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { autofillFieldsAction } from '../actions/autofill-form';
import { toast } from 'sonner';

interface DynamicFormProps {
  schema: DynamicFormSchema;
  onSubmit: (data: any) => Promise<void>;
  isSubmitting?: boolean;
  initialData?: Record<string, unknown>;
}

export function DynamicForm({ schema, onSubmit, isSubmitting = false, initialData }: DynamicFormProps) {
  // Guard against invalid schemas
  if (!schema?.fields) {
    return (
      <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-md">
        Error: Form schema is invalid or missing fields.
      </div>
    );
  }

  const generateZodSchema = (fields: DynamicField[]) => {
    const shape: Record<string, any> = {};

    fields.forEach((field) => {
      let validator: any;

      switch (field.type) {
        case 'text':
        case 'textarea':
          validator = z.string();
          break;
        case 'select':
        case 'range':
          validator = z.string();
          break;
        case 'multiselect':
          validator = z.array(z.string());
          break;
        case 'scale':
          validator = z.coerce.number();
          if (field.min !== undefined) validator = validator.min(field.min);
          if (field.max !== undefined) validator = validator.max(field.max);
          break;
        case 'boolean':
          validator = z.boolean();
          break;
        case 'date':
          validator = z.string(); // ISO date string
          break;
        default:
          validator = z.string();
      }

      // Handle multi-instance (repeating fields)
      if (field.allowMultiple) {
        validator = z.array(validator);
      }

      if (!field.required) {
        validator = validator.optional();
      } else {
        if (field.type === 'text' || field.type === 'textarea') {
          validator = validator.min(1, 'This field is required');
        } else if (field.type === 'select' || field.type === 'range') {
          validator = validator.min(1, 'Please select an option');
        }
      }

      shape[field.id] = validator;
    });

    return z.object(shape);
  };

  const zodSchema = generateZodSchema(schema.fields);
  type FormData = z.infer<typeof zodSchema>;

  // Build default values
  const buildDefaults = () => {
    if (initialData) return initialData;
    const defaults: Record<string, any> = {};
    schema.fields.forEach((field) => {
      if (field.defaultValue !== undefined) {
        defaults[field.id] = field.defaultValue;
      } else if (field.allowMultiple) {
        defaults[field.id] = field.type === 'boolean' ? [false] : ['']; 
      } else if (field.type === 'multiselect') {
        defaults[field.id] = [];
      } else if (field.type === 'boolean') {
        defaults[field.id] = false;
      } else if (field.type === 'scale') {
        defaults[field.id] = field.min || 1;
      } else {
        defaults[field.id] = ''; // Ensure RHF registers all fields
      }
    });
    return defaults;
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(zodSchema),
    defaultValues: buildDefaults(),
  });

  const [isAutofillingAll, setIsAutofillingAll] = useState(false);
  const [autofillingFieldId, setAutofillingFieldId] = useState<string | null>(null);

  const handleAutofillAll = async () => {
    setIsAutofillingAll(true);
    try {
      const results = await autofillFieldsAction(schema.title, schema.contextUsed || [], schema.fields);
      Object.entries(results).forEach(([key, val]) => {
        if (val !== undefined) {
          setValue(key as any, val, { shouldValidate: true, shouldDirty: true });
        }
      });
      toast.success('Form magically filled!');
    } catch (error) {
      toast.error('Failed to autofill form.');
    } finally {
      setIsAutofillingAll(false);
    }
  };

  const handleAutofillField = async (field: DynamicField) => {
    setAutofillingFieldId(field.id);
    try {
      const results = await autofillFieldsAction(schema.title, schema.contextUsed || [], [field]);
      if (results[field.id] !== undefined) {
        setValue(field.id as any, results[field.id], { shouldValidate: true, shouldDirty: true });
        toast.success(`Guessed: ${field.label}`);
      }
    } catch (error) {
      toast.error(`Failed to guess ${field.label}`);
    } finally {
      setAutofillingFieldId(null);
    }
  };

  // Scale labels
  const getScaleLabel = (value: number, min: number, max: number) => {
    const normalized = (value - min) / (max - min);
    if (normalized <= 0.2) return 'Very Low';
    if (normalized <= 0.4) return 'Low';
    if (normalized <= 0.6) return 'Moderate';
    if (normalized <= 0.8) return 'High';
    return 'Very High';
  };

  return (
    <div className="space-y-8 relative">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{schema.title}</h2>
          <p className="text-sm text-muted-foreground">{schema.description}</p>
        </div>
        <Button 
          type="button" 
          variant="secondary" 
          onClick={handleAutofillAll} 
          disabled={isAutofillingAll || isSubmitting}
          className="shrink-0 gap-2 font-medium text-purple-700 bg-purple-100 hover:bg-purple-200 border border-purple-200"
        >
          {isAutofillingAll ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Wand2 className="w-4 h-4" />
          )}
          Auto-fill with AI
        </Button>
      </div>

      <form 
        onSubmit={handleSubmit(
          (data) => {
            console.log("Validation Passed! Submitting Data:", data);
            return onSubmit(data);
          },
          (errs) => {
            console.error("Validation Errors:", errs);
            toast.error("Please fix the validation errors before continuing.");
          }
        )} 
        className="space-y-10"
      >
        {schema.fields.map((field) => {
          const value = watch(field.id as any);
          
          const renderField = (index?: number) => {
            const fieldId = index !== undefined ? `${field.id}.${index}` : field.id;
            const fieldValue = index !== undefined ? (value as any[])?.[index] : value;
            const fieldError = index !== undefined ? (errors[field.id] as any)?.[index] : errors[field.id];

            return (
              <div key={fieldId} className="flex gap-2 items-start">
                <div className="flex-1 space-y-2">
                  {/* TEXT */}
                  {field.type === 'text' && (
                    <Input
                      id={fieldId}
                      placeholder={field.placeholder}
                      {...register(fieldId as any)}
                      className={fieldError ? 'border-destructive' : ''}
                    />
                  )}

                  {/* TEXTAREA */}
                  {field.type === 'textarea' && (
                    <Textarea
                      id={fieldId}
                      placeholder={field.placeholder}
                      {...register(fieldId as any)}
                      className={fieldError ? 'border-destructive' : ''}
                      rows={3}
                    />
                  )}

                  {/* SELECT */}
                  {(field.type === 'select' || field.type === 'range') && (
                    <SelectWithCustom
                      field={field}
                      value={fieldValue as string}
                      onChange={(val) => setValue(fieldId as any, val, { shouldValidate: true })}
                      hasError={!!fieldError}
                      placeholder={field.type === 'range' ? (field.placeholder || 'Select a range') : (field.placeholder || 'Select an option')}
                    />
                  )}

                  {/* MULTISELECT */}
                  {field.type === 'multiselect' && (
                    <MultiselectField
                      field={field}
                      value={(fieldValue as string[]) || []}
                      onChange={(val) => setValue(fieldId as any, val, { shouldValidate: true })}
                      hasError={!!fieldError}
                    />
                  )}

                  {/* SCALE */}
                  {field.type === 'scale' && (
                    <ScaleField
                      field={field}
                      value={(fieldValue as number) || field.min || 1}
                      onChange={(val) => setValue(fieldId as any, val, { shouldValidate: true })}
                    />
                  )}

                  {/* BOOLEAN */}
                  {field.type === 'boolean' && (
                    <div className="flex items-center gap-3 pt-1">
                      <Switch
                        id={fieldId}
                        checked={(fieldValue as boolean) || false}
                        onCheckedChange={(val) => setValue(fieldId as any, val, { shouldValidate: true })}
                      />
                      <Label htmlFor={fieldId} className="text-sm text-muted-foreground cursor-pointer">
                        {fieldValue ? 'Yes' : 'No'}
                      </Label>
                    </div>
                  )}

                  {/* DATE */}
                  {field.type === 'date' && (
                    <Input
                      id={fieldId}
                      type="date"
                      {...register(fieldId as any)}
                      className={fieldError ? 'border-destructive' : ''}
                    />
                  )}

                  {fieldError && (
                    <p className="text-xs font-medium text-destructive">
                      {fieldError.message as string}
                    </p>
                  )}
                </div>

                {index !== undefined && Array.isArray(value) && value.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      const newValue = [...(value as any[])];
                      newValue.splice(index, 1);
                      setValue(field.id as any, newValue, { shouldValidate: true });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            );
          };

          return (
            <div key={field.id} className="space-y-2 relative group md:pr-12">
              <div className="flex items-center justify-between gap-4">
                <Label 
                  htmlFor={field.id} 
                  className="flex items-start gap-1 font-semibold text-foreground/90 text-[15px] leading-relaxed"
                >
                  <span className="flex-1">{field.label}</span>
                  {field.required && <span className="text-destructive shrink-0">*</span>}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-purple-600 hover:text-purple-700 hover:bg-purple-100 opacity-0 group-hover:opacity-100 transition-opacity md:absolute md:right-0 md:top-0"
                  onClick={() => handleAutofillField(field)}
                  disabled={autofillingFieldId === field.id || isAutofillingAll}
                  title="Guess with AI"
                >
                  {autofillingFieldId === field.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Wand2 className="w-3 h-3" />
                  )}
                  <span className="sr-only">Auto-fill this field</span>
                </Button>
              </div>

              {field.description && (
                <p className="text-sm text-muted-foreground/80 leading-relaxed italic">{field.description}</p>
              )}

              {field.allowMultiple ? (
                <div className="space-y-4 p-4 rounded-xl bg-muted/30 border border-muted/50 transition-all">
                  {(value as any[] || ['']).map((_, i) => renderField(i))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full gap-2 text-xs h-9 border border-dashed hover:border-primary hover:text-primary hover:bg-primary/5 rounded-lg"
                    onClick={() => {
                      const cur = (value as any[]) || [];
                      const empty = field.type === 'boolean' ? false : '';
                      setValue(field.id as any, [...cur, empty], { shouldValidate: true });
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </Button>
                </div>
              ) : (
                renderField()
              )}
            </div>
          );
        })}

        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full" 
            disabled={isSubmitting}
            onClick={() => {
              console.log("SUBMIT BUTTON CLICKED!");
              console.log("isSubmitting:", isSubmitting);
              console.log("Form Values:", watch());
            }}
          >
            {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save & Continue
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Enhanced select that handles "allowCustom" by providing an "Other..." option
 * that reveals a text input.
 */
function SelectWithCustom({
  field,
  value,
  onChange,
  hasError,
  placeholder,
}: {
  field: DynamicField;
  value: string;
  onChange: (val: string) => void;
  hasError: boolean;
  placeholder: string;
}) {
  const options = field.options || [];
  const isCustomEnabled = field.allowCustom;
  
  // Determine if the current value is one of the standard options
  const isStandardOption = options.includes(value) || value === '';
  const [showCustomInput, setShowCustomInput] = useState(!isStandardOption && isCustomEnabled);
  const [customValue, setCustomValue] = useState(!isStandardOption ? value : '');

  const handleSelectChange = (val: string) => {
    if (val === '__custom__') {
      setShowCustomInput(true);
      onChange(customValue);
    } else {
      setShowCustomInput(false);
      onChange(val);
    }
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setCustomValue(newVal);
    onChange(newVal);
  };

  // If a standard option is selected but custom input is shown, we need to sync
  // This can happen if the value changes from outside (e.g. autofill)
  const effectiveValue = showCustomInput ? '__custom__' : value;

  return (
    <div className="space-y-2">
      <Select value={effectiveValue} onValueChange={handleSelectChange}>
        <SelectTrigger className={hasError ? 'border-destructive' : ''}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
          {isCustomEnabled && (
            <SelectItem value="__custom__" className="text-purple-600 font-medium">
              Other...
            </SelectItem>
          )}
        </SelectContent>
      </Select>

      {showCustomInput && (
        <div className="flex gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
          <Input
            placeholder="Please specify..."
            value={customValue}
            onChange={handleCustomChange}
            className={cn("flex-1", hasError && !customValue ? 'border-destructive' : '')}
            autoFocus
          />
          <Button 
            type="button" 
            variant="ghost" 
            size="sm" 
            className="text-muted-foreground hover:text-foreground h-9"
            onClick={() => {
              setShowCustomInput(false);
              onChange('');
            }}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Multiselect rendered as a checkbox group with selected badges
 */
function MultiselectField({
  field,
  value,
  onChange,
  hasError,
}: {
  field: DynamicField;
  value: string[];
  onChange: (val: string[]) => void;
  hasError: boolean;
}) {
  const toggleOption = (opt: string) => {
    if (value.includes(opt)) {
      onChange(value.filter((v) => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div className="space-y-3">
      {/* Selected badges */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v) => (
            <Badge
              key={v}
              variant="secondary"
              className="gap-1 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-colors"
              onClick={() => toggleOption(v)}
            >
              {v}
              <X className="w-3 h-3" />
            </Badge>
          ))}
        </div>
      )}

      {/* Checkbox grid */}
      <div
        className={cn(
          'grid gap-2 rounded-lg border p-3',
          hasError ? 'border-destructive' : 'border-border',
          (field.options?.length || 0) > 6 ? 'grid-cols-2' : 'grid-cols-1'
        )}
      >
        {field.options?.map((opt) => (
          <label
            key={opt}
            className={cn(
              'flex items-center gap-2.5 px-2 py-1.5 rounded-md cursor-pointer text-sm transition-colors',
              value.includes(opt)
                ? 'bg-primary/10 text-primary font-medium'
                : 'hover:bg-muted'
            )}
          >
            <Checkbox
              checked={value.includes(opt)}
              onCheckedChange={() => toggleOption(opt)}
            />
            {opt}
          </label>
        ))}
      </div>
    </div>
  );
}

/**
 * Scale rendered as a visual slider with labels
 */
function ScaleField({
  field,
  value,
  onChange,
}: {
  field: DynamicField;
  value: number;
  onChange: (val: number) => void;
}) {
  const min = field.min ?? 1;
  const max = field.max ?? 5;
  const steps = max - min;

  // Build scale labels from options or generate defaults
  const scaleLabels: string[] = field.options?.length
    ? field.options
    : Array.from({ length: steps + 1 }, (_, i) => {
        const v = min + i;
        const normalized = (v - min) / (max - min);
        if (normalized <= 0.2) return 'Very Low';
        if (normalized <= 0.4) return 'Low';
        if (normalized <= 0.6) return 'Moderate';
        if (normalized <= 0.8) return 'High';
        return 'Very High';
      });

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center gap-4">
        <Slider
          value={[value]}
          onValueChange={([v]) => onChange(v)}
          min={min}
          max={max}
          step={1}
          className="flex-1"
        />
        <span className="text-sm font-semibold w-8 text-center">{value}</span>
      </div>

      {/* Scale tick labels */}
      <div className="flex justify-between px-1">
        {scaleLabels.map((label, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(min + i)}
            className={cn(
              'text-[10px] leading-tight text-center cursor-pointer transition-colors px-1',
              value === min + i
                ? 'text-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
            style={{ width: `${100 / scaleLabels.length}%` }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
