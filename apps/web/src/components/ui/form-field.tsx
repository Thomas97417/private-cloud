import type { ReactNode } from "react";

import { Label } from "./label";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  error,
  action,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Label htmlFor={id}>{label}</Label>
        {action}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
