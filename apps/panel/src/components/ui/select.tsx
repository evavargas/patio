import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";

export interface SelectOption {
  value: string;
  label: string;
}

// Radix no admite value="" en un item: el valor vacio (filtro "todos") viaja con este centinela.
const EMPTY = "__empty__";

interface Props {
  id: string;
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

/** Select de shadcn sobre Radix. El label se asocia por `id` (htmlFor); el menu se ancla debajo del campo. */
export function Select({ id, value, options, onValueChange, className, ...rest }: Props) {
  return (
    <SelectPrimitive.Root value={value === "" ? EMPTY : value} onValueChange={(v) => onValueChange(v === EMPTY ? "" : v)} disabled={rest.disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-invalid={rest["aria-invalid"]}
        aria-describedby={rest["aria-describedby"]}
        className={cn(
          "flex min-h-touch w-full items-center justify-between gap-2 rounded-md border-2 border-border bg-surface-raised px-3 text-start text-base text-text aria-[invalid=true]:border-danger disabled:opacity-60",
          className,
        )}
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon asChild>
          <ChevronDown aria-hidden="true" className="size-5 shrink-0" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-hidden rounded-md border-2 border-border bg-surface-raised text-text shadow-floating"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value === "" ? EMPTY : o.value}
                className="relative flex min-h-touch cursor-pointer items-center rounded-sm py-2 ps-8 pe-3 text-base data-[highlighted]:bg-primary-soft data-[highlighted]:outline-none"
              >
                <SelectPrimitive.ItemIndicator className="absolute start-2 inline-flex">
                  <Check aria-hidden="true" className="size-4" />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
