import { useFormContext } from "react-hook-form";
import { z } from "zod";

import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

export const consentSchema = z
  .boolean()
  .refine((v) => v, "Необходимо согласие на обработку данных");

interface Props {
  className?: string;
  messageClassName?: string;
}

export function ConsentCheckbox({ className, messageClassName }: Props) {
  const { control } = useFormContext();

  return (
    <FormField
      control={control}
      name="consent"
      render={({ field: { value, onChange, ...field } }) => (
        <FormItem>
          <label
            className={cn(
              "flex items-start gap-2 text-xs leading-relaxed cursor-pointer select-none",
              className
            )}
          >
            <FormControl>
              <input
                {...field}
                {...{ toolparamdescription: "Согласие клиента на обработку персональных данных" }}
                type="checkbox"
                checked={value}
                onChange={(e) => onChange(e.target.checked)}
                className="size-4 shrink-0 mt-0.5 accent-denim-300 cursor-pointer"
              />
            </FormControl>
            <span>
              Я принимаю{" "}
              <a href="/policy/" target="_blank" className="underline">
                условия обработки данных
              </a>
            </span>
          </label>
          <FormMessage className={cn("static block", messageClassName)} />
        </FormItem>
      )}
    />
  );
}
