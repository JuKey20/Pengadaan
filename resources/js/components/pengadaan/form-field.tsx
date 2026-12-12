import type { InputHTMLAttributes, ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type FormFieldProps = {
    id: string;
    label: string;
    error?: string;
    required?: boolean;
    hint?: string;
    className?: string;
    children?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>;

export function FormField({
    id,
    label,
    error,
    required,
    hint,
    className,
    children,
    ...inputProps
}: FormFieldProps) {
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy =
        [hint ? hintId : null, error ? errorId : null]
            .filter(Boolean)
            .join(' ') || undefined;

    return (
        <div className={cn('space-y-1.5', className)}>
            <Label htmlFor={id}>
                {label}
                {required && (
                    <span
                        aria-hidden="true"
                        className="ml-0.5 text-destructive"
                    >
                        *
                    </span>
                )}
            </Label>

            {children ?? (
                <Input
                    id={id}
                    required={required}
                    aria-invalid={error ? 'true' : 'false'}
                    aria-describedby={describedBy}
                    className="min-h-11 text-base"
                    {...inputProps}
                />
            )}

            {hint && !error && (
                <p id={hintId} className="text-xs text-muted-foreground">
                    {hint}
                </p>
            )}

            {error && (
                <p
                    id={errorId}
                    role="alert"
                    className="text-sm text-destructive"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
