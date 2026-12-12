import { cn } from '@/lib/utils';

export type RadioCardOption<T extends string> = {
    value: T;
    label: string;
};

type RadioCardGroupProps<T extends string> = {
    legend: string;
    name: string;
    value: T;
    options: RadioCardOption<T>[];
    onChange: (value: T) => void;
    columns?: 1 | 2 | 3;
};

export function RadioCardGroup<T extends string>({
    legend,
    name,
    value,
    options,
    onChange,
    columns = 2,
}: RadioCardGroupProps<T>) {
    const gridClass =
        columns === 1
            ? 'space-y-2'
            : columns === 3
              ? 'grid grid-cols-3 gap-2'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2';

    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{legend}</legend>
            <div className={gridClass}>
                {options.map((option) => {
                    const inputId = `${name}-${option.value}`;

                    return (
                        <label
                            key={option.value}
                            htmlFor={inputId}
                            className={cn(
                                'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                                'has-[:checked]:border-primary has-[:checked]:bg-primary/5',
                            )}
                        >
                            <input
                                id={inputId}
                                type="radio"
                                name={name}
                                value={option.value}
                                checked={value === option.value}
                                onChange={() => onChange(option.value)}
                                className="size-4 accent-primary"
                            />
                            <span>{option.label}</span>
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}
