import { useEffect, useState } from "react";
import { Button } from "@components/common/ui";
import { Modal } from "@components/common/Modal";

export interface PromptChoice {
  label: string;
  value: string;
}

export interface PromptOptions {
  label: string;
  defaultValue?: string;
  required?: boolean;
  minLength?: number;
  choices?: readonly PromptChoice[];
}

interface PromptDialogProps {
  isOpen: boolean;
  title: string;
  options: PromptOptions | null;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

export function PromptDialog({
  isOpen,
  title,
  options,
  onCancel,
  onConfirm,
}: PromptDialogProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && options) {
      setValue(options.defaultValue ?? "");
      setError("");
    }
  }, [isOpen, options]);

  if (!options) return null;

  const minLength = options.minLength ?? (options.required ? 1 : 0);

  const submit = () => {
    const trimmed = value.trim();
    if (options.required && trimmed.length === 0) {
      setError("This field is required.");
      return;
    }
    if (trimmed.length < minLength) {
      setError(
        `Must be at least ${minLength} character${minLength === 1 ? "" : "s"}.`,
      );
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={submit}>Confirm</Button>
        </>
      }
    >
      <label
        htmlFor="prompt-dialog-input"
        className="block text-sm font-medium text-slate-700"
      >
        {options.label}
      </label>
      {options.choices ? (
        <select
          id="prompt-dialog-input"
          autoFocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "prompt-dialog-error" : undefined}
          className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
            error ? "border-red-400" : "border-slate-300"
          }`}
        >
          <option value="" disabled>
            Select an option
          </option>
          {options.choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      ) : (
        <textarea
          id="prompt-dialog-input"
          autoFocus
          rows={3}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "prompt-dialog-error" : undefined}
          className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
            error ? "border-red-400" : "border-slate-300"
          }`}
        />
      )}
      {error ? (
        <p
          id="prompt-dialog-error"
          role="alert"
          className="mt-1 text-xs text-red-600"
        >
          {error}
        </p>
      ) : minLength > 0 ? (
        <p className="mt-1 text-xs text-slate-500">
          At least {minLength} character{minLength === 1 ? "" : "s"}.
        </p>
      ) : null}
    </Modal>
  );
}
