import type { ReactNode } from "react";

import { Label } from "./label";

interface FormFieldProps {
  id: string;
  label: string;
  hideLabel?: boolean;
  error?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hideLabel,
  error,
  action,
  children,
}: FormFieldProps) {
  const fieldLabel = (
    <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
      {label}
    </Label>
  );

  return (
    <div className="space-y-2">
      {hideLabel && !action ? (
        fieldLabel
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {fieldLabel}
          {action}
        </div>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
