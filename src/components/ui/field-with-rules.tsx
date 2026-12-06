import React from "react";
import { cn } from "@utils/cn";
import { Input, Select, Textarea, Label } from "@components/common/ui";

type FieldValue = string | number | boolean | null | undefined;

interface FieldWithRulesProps<Value extends FieldValue = FieldValue> {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "checkbox" | "date";
  value?: Value;
  onChange?: (value: Value) => void;
  disabled?: boolean;
  readOnly?: boolean;
  hidden?: boolean;
  required?: boolean;
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    minValue?: number;
    maxValue?: number;
  };
  options?: { value: string | number; label: string }[];
}

export function FieldWithRules<Value extends FieldValue = FieldValue>({
  name,
  label,
  type,
  value,
  onChange,
  disabled,
  readOnly,
  hidden,
  required = false,
  validation,
  options,
}: FieldWithRulesProps<Value>) {
  if (hidden) {
    return null;
  }

  const classes = cn(
    "mb-4",
    disabled && "opacity-50 cursor-not-allowed",
    readOnly && "bg-slate-100",
  );

  const renderInput = (): JSX.Element => {
    if (type === "text") {
      return (
        <Input
          id={name}
          value={String(value ?? "")}
          onChange={(e) => onChange?.(e.target.value as unknown as Value)}
          disabled={disabled || readOnly}
          placeholder={required ? undefined : `Enter ${label.toLowerCase()}`}
        />
      );
    }
    if (type === "textarea") {
      return (
        <Textarea
          id={name}
          value={String(value ?? "")}
          onChange={(e) => onChange?.(e.target.value as unknown as Value)}
          disabled={disabled || readOnly}
          placeholder={required ? undefined : `Enter ${label.toLowerCase()}`}
        />
      );
    }
    if (type === "select") {
      return (
        <Select disabled={disabled || readOnly}>
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      );
    }
    if (type === "checkbox") {
      return (
        <input
          type="checkbox"
          id={name}
          checked={Boolean(value)}
          onChange={(e) => onChange?.(e.target.checked as unknown as Value)}
          disabled={disabled || readOnly}
        />
      );
    }
    if (type === "date") {
      return (
        <input
          type="date"
          id={name}
          value={String(value ?? "")}
          onChange={(e) => onChange?.(e.target.value as unknown as Value)}
          disabled={disabled || readOnly}
        />
      );
    }
    return <span>{label}</span>;
  };

  return (
    <div className={classes}>
      <Label htmlFor={name}>{label}</Label>
      {renderInput()}
    </div>
  );
}
