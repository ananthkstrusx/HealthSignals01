
import React from 'react';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export interface TextFieldProps {
  label: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  type?: string;
  disabled?: boolean;
  required?: boolean;
  control?: any;
}

const TextField: React.FC<TextFieldProps> = ({
  label,
  name,
  value,
  onChange,
  placeholder = "",
  multiline = false,
  rows = 3,
  type = "text",
  disabled = false,
  required = false,
  control
}) => {
  // If used with React Hook Form
  if (control && name) {
    return (
      <FormField
        control={control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{label}{required && <span className="text-red-500 ml-1">*</span>}</FormLabel>
            <FormControl>
              {multiline ? (
                <Textarea 
                  disabled={disabled}
                  placeholder={placeholder}
                  rows={rows}
                  {...field}
                />
              ) : (
                <Input 
                  type={type}
                  disabled={disabled}
                  placeholder={placeholder}
                  {...field}
                />
              )}
            </FormControl>
          </FormItem>
        )}
      />
    );
  }
  
  // If used as controlled component - DO NOT use FormLabel here as it's not in a Form context
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (onChange) {
      onChange(e.target.value);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {multiline ? (
        <Textarea
          value={value || ""}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
        />
      ) : (
        <Input
          type={type}
          value={value || ""}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
        />
      )}
    </div>
  );
};

export default TextField;
