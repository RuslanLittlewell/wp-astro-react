import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import React, { FC, useMemo } from "react";
import { CogIcon, FuelIcon, GaugeIcon, ChevronDown } from "lucide-react";

import { z } from "zod";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import IntlTelInput from "intl-tel-input/react";
import "intl-tel-input/styles";
import { useResultModalStore } from "@/stores/resultModal";
import { sendToCF7 } from "@/lib/cf7";
import {
  ConsentCheckbox,
  consentSchema,
} from "@/components/Shared/ConsentCheckbox";

interface Prices {
  pledge: string | number;
  overrun: string | number;
  one_day: string | number;
  more_than_week: string | number;
  almost_month: string | number;
  more_month: string | number;
}

interface CarInfo {
  engine?: string;
  fuel_consumption?: string;
  transmission?: string;
}

interface Props {
  fields: { prices: Prices; car?: { car_info?: CarInfo } };
  className?: string;
  carName?: string;
  handleClose: () => void;
}

const schema = z.object({
  username: z.string().min(2, "Укажите имя"),
  userphone: z.string().min(5, "Укажите телефон"),
  rentalPeriod: z.number("Минимум 1 сутки").min(1, "Минимум 1 сутки"),
  consent: consentSchema,
});

type FormValues = z.infer<typeof schema>;

export const QuickOrder: FC<Props> = ({
  fields,
  className,
  carName,
  handleClose,
}) => {
  const { prices } = fields;
  const carInfo = fields.car?.car_info;
  const { openWith } = useResultModalStore();

  const toNum = (v: string | number | undefined): number => {
    if (v == null) return 0;
    if (typeof v === "number") return v;
    const cleaned = v.replace(/[^0-9.,-]/g, "").replace(/,/g, ".");
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const formatBYN = (n: number): string =>
    n
      ? new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n) +
        " BYN"
      : "Добавьте кол. суток";

  type TierKey = "one_day" | "more_than_week" | "almost_month" | "more_month";

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { rentalPeriod: 1, username: "", userphone: "", consent: true },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const rentalPeriod = form.watch("rentalPeriod");

  const tier: { key: TierKey; label: string } = useMemo(() => {
    if (rentalPeriod >= 30)
      return { key: "more_month", label: "Более 30 суток" };
    if (rentalPeriod >= 11)
      return { key: "almost_month", label: "11–29 суток" };
    if (rentalPeriod >= 3)
      return { key: "more_than_week", label: "3–10 суток" };
    return { key: "one_day", label: "1–2 суток" };
  }, [rentalPeriod]);

  const TIERS: { key: TierKey; label: string }[] = [
    { key: "one_day", label: "1–2 суток" },
    { key: "more_than_week", label: "3–10 суток" },
    { key: "almost_month", label: "11–29 суток" },
    { key: "more_month", label: "30+ суток" },
  ];

  const withUnit = (v: string | number | undefined, unit: string) => {
    if (v == null || v === "" || v === 0 || v === "0") return null;
    return /^[\d\s.,]+$/.test(String(v)) ? `${v} ${unit}` : String(v);
  };
  const pledge = withUnit(prices.pledge, "BYN");
  const overrun = withUnit(prices.overrun, "BYN/км");

  const tariffList = (
    <ul className="text-sm text-denim-900 divide-y divide-denim-900/10">
      {TIERS.map((t) => {
        const price = toNum(prices[t.key]);
        const active = t.key === tier.key;
        return (
          <li
            key={t.key}
            className={cn(
              "flex justify-between py-1.5 px-2 rounded-md",
              active && "bg-denim-300/25 font-semibold"
            )}
          >
            <span>{t.label}</span>
            <span>
              {t.key === "more_month" || !price
                ? "индивидуально"
                : `${price} BYN/сутки`}
            </span>
          </li>
        );
      })}
    </ul>
  );

  const daily = toNum(prices[tier.key]);
  const isIndividual = tier.key === "more_month";
  const totalWithPledge = !isIndividual ? daily * rentalPeriod : 0;

  const onSubmit: SubmitHandler<FormValues> = async (values: FormValues) => {
    const id = 693;
    try {
      const r = await sendToCF7({
        formId: id,
        values: {
          consent: values.consent,
          username: values.username,
          userphone: values.userphone,
          rentalPeriod: `${rentalPeriod}`,
          car: carName,
          price: isIndividual
            ? "Индивидуальный расчет"
            : formatBYN(totalWithPledge),
        },
      });
      if (r.status === "mail_sent") {
        openWith("success");
        form.reset();
      } else {
        openWith("error");
      }
    } catch (e) {
      openWith("error");
    }

    handleClose();
  };

  return (
    <div
      className={cn(
        "bg-denim-700/40 border border-white/20 rounded-2xl p-4 shadow-lg backdrop-blur-md",
        className
      )}
    >
      <Form {...form}>
        <form
          {...{
            toolname: "quick_order_car_rental",
            tooldescription:
              "Быстрый заказ аренды конкретного автомобиля в Бресте (Car1.by): имя, телефон и срок аренды в сутках. Менеджер свяжется с клиентом.",
          }}
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col flex-1 gap-3 lg:gap-4"
        >
          {/* Инфо */}
          {/* <div className="flex gap-2">
            <FieldRow label="Тариф" value={tier.label} />
            <FieldRow label="Перепробег" value={String(prices.overrun)} />
          </div> */}
          <FormField
            name="username"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-denim-400 lg:text-sm">
                  Ваше имя
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Иван"
                    className="bg-denim-100 px-4 py-3 lg:py-2 text-base lg:text-base text-denim-800"
                  />
                </FormControl>
                <FormMessage className="static block mt-1" />
              </FormItem>
            )}
          />
          {/* Телефон */}
          <FormField
            name="userphone"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-denim-400 lg:text-sm">
                  Телефон
                </FormLabel>
                <FormControl>
                  <Controller
                    name="phone"
                    render={({ field: ctrl }) => (
                      <IntlTelInput
                        initialValue={field.value}
                        onChangeNumber={field.onChange}
                        inputProps={{ name: "userphone", ...{ toolparamdescription: "Телефон клиента в международном формате, например +375291234567" } }}
                        initOptions={{
                          initialCountry: "by",
                          containerClass:
                            "flex w-full rounded-xl border border-input shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 focus-visible:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 bg-denim-100 px-4 py-3 lg:py-2 text-base lg:text-base text-denim-800",
                          nationalMode: false,
                          separateDialCode: true,
                          countrySearch: false, // поле поиска без name ломает валидацию схемы WebMCP
                          loadUtils: () =>
                            import("public/tel-utils.mjs" as any),
                        }}
                      />
                    )}
                  />
                </FormControl>
                <FormMessage className="static block mt-1" />
              </FormItem>
            )}
          />

          {/* Дни */}
          <FormField
            name="rentalPeriod"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-denim-400 lg:text-sm">
                  Количество суток аренды
                </FormLabel>
                <div className="flex items-stretch gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Меньше суток"
                    className="h-auto w-14 rounded-xl bg-denim-100 text-2xl lg:text-xl text-denim-800 border-input"
                    disabled={!(field.value > 1)}
                    onClick={() => field.onChange(Math.max(1, (field.value || 1) - 1))}
                  >
                    −
                  </Button>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      {...field}
                      onChange={(e) =>
                        field.onChange(e.currentTarget.valueAsNumber)
                      }
                      className="number-input-orange flex-1 text-center bg-denim-100 px-4 py-3 lg:py-2 text-base lg:text-base text-denim-800"
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Больше суток"
                    className="h-auto w-14 rounded-xl bg-denim-100 text-2xl lg:text-xl text-denim-800 border-input"
                    onClick={() => field.onChange((Number.isFinite(field.value) ? field.value : 0) + 1)}
                  >
                    +
                  </Button>
                </div>
                <FormMessage className="static block mt-1" />
              </FormItem>
            )}
          />

          {/* Текущая ставка */}
          <div className="mb-2 text-xs lg:text-sm text-denim-300">
            {isIndividual ? (
              <span>
                Для аренды на срок более 30 суток действует индивидуальный
                расчёт.
              </span>
            ) : (
              <span>
                Текущая ставка:{" "}
                <b className="text-denim-900">{daily} BYN/сутки</b>
              </span>
            )}
          </div>

          <div className="h-px bg-neutral-800" />

          {/* Итого */}
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-denim-900 text-sm lg:text-base">Итого:</span>
              <span className="text-xl lg:text-2xl text-end font-semibold">
                {isIndividual
                  ? "Индивидуальный расчет"
                  : formatBYN(totalWithPledge)}
              </span>
            </div>
            <div className="text-xs lg:text-sm text-denim-900/70">
              Тариф: {tier.label}
            </div>
          </div>

          {/* Тарифы */}
          <div className="hidden md:block">
            <div className="text-denim-400 text-sm mb-1">Тарифы</div>
            {tariffList}
          </div>
          <details className="md:hidden group/tariffs">
            <summary className="flex items-center justify-between cursor-pointer list-none text-denim-400 text-sm">
              Все тарифы
              <ChevronDown className="size-4 transition-transform group-open/tariffs:rotate-180" />
            </summary>
            <div className="mt-1">{tariffList}</div>
          </details>

          {/* Условия */}
          {(pledge || overrun) && (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {pledge && (
                <div className="rounded-xl bg-denim-100 px-3 py-2">
                  <div className="text-denim-400 text-xs">Залог</div>
                  <div className="text-denim-900 font-semibold">{pledge}</div>
                </div>
              )}
              {overrun && (
                <div className="rounded-xl bg-denim-100 px-3 py-2">
                  <div className="text-denim-400 text-xs">Перепробег</div>
                  <div className="text-denim-900 font-semibold">{overrun}</div>
                </div>
              )}
            </div>
          )}

          {/* Характеристики */}
          {(carInfo?.engine ||
            carInfo?.fuel_consumption ||
            carInfo?.transmission) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-denim-900">
              {carInfo?.engine && (
                <span className="flex items-center gap-1">
                  <GaugeIcon className="size-4" />
                  {carInfo.engine}
                </span>
              )}
              {carInfo?.fuel_consumption && (
                <span className="flex items-center gap-1">
                  <FuelIcon className="size-4" />
                  {carInfo.fuel_consumption}
                </span>
              )}
              {carInfo?.transmission && (
                <span className="flex items-center gap-1">
                  <CogIcon className="size-4" />
                  {carInfo.transmission}
                </span>
              )}
            </div>
          )}

          <ConsentCheckbox className="text-denim-900" />

          <div className="mt-auto sticky bottom-0 -mx-1 px-1 pt-1">
          <Button
            type="submit"
            className="w-full rounded-xl bg-denim-300 hover:bg-denim-300/80"
            size="lg"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? "Отправляем..."
              : "Оставить заявку на аренду"}
          </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="w-full">
      <div className="text-denim-400 text-xs mb-1">{label}</div>
      <div className="bg-denim-100 rounded-xl px-4 py-1 lg:py-2 text-sm lg:text-md flex items-center justify-between">
        <span className="text-denim-800">{value}</span>
      </div>
    </div>
  );
}
