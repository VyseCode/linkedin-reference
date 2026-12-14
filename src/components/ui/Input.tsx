import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
}

export function FieldLabel({ label, htmlFor, hint, error }: FieldProps) {
  return (
    <div className="mb-1">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-text-primary">
        {label}
      </label>
      {hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
      {error ? (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inputClasses =
  "w-full rounded-md border border-text-secondary/40 bg-white px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-2 focus:outline-accent/30 disabled:bg-bg-hover disabled:text-text-muted";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export function Input({ error, className = "", id, ...props }: InputProps) {
  return (
    <input
      id={id}
      aria-invalid={error ? true : undefined}
      className={`${inputClasses} ${error ? "border-danger" : ""} ${className}`}
      {...props}
    />
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export function Textarea({ error, className = "", id, ...props }: TextareaProps) {
  return (
    <textarea
      id={id}
      aria-invalid={error ? true : undefined}
      className={`${inputClasses} resize-y ${error ? "border-danger" : ""} ${className}`}
      {...props}
    />
  );
}
