import {
  PhoneIcon,
  TelegramIcon,
  WhatsAppIcon,
} from "@/components/Shared/Icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import React, { FC, useMemo } from "react";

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

interface Props {
  fields: { prices: Prices, transfer: boolean };
  className?: string;
  carName?: string;
  options: any;
}

const schema = z.object({
  username: z.string().min(2, "Укажите имя"),
  rentalPeriod: z.number("Минимум 1 сутки").min(1, "Минимум 1 сутки"),
  userphone: z.string().min(5, "Укажите телефон"),
  consent: consentSchema,
});

type FormValues = z.infer<typeof schema>;

export const RentalCalculatorCard: FC<Props> = ({
  fields,
  className,
  carName,
  options,
}) => {
  const isTransfer = fields.transfer;
  const { prices } = fields;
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
      : isTransfer ? "Трансфер" : "Добавьте кол. суток";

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

  const daily = toNum(prices[tier.key]);
  const isIndividual = tier.key === "more_month";
  const totalWithPledge = !isIndividual ? daily * rentalPeriod : 0;

  const tiers: { key: TierKey; label: string }[] = [
    { key: "one_day", label: "1–2" },
    { key: "more_than_week", label: "3–10" },
    { key: "almost_month", label: "11–29" },
    { key: "more_month", label: "30+" },
  ];

  const onSubmit: SubmitHandler<FormValues> = async (values: FormValues) => {
    const id = 693;
    try {
      const r = await sendToCF7({
        formId: id,
        values: {
          consent: values.consent,
          username: values.username,
          userphone: values.userphone,
          rentalPeriod: isTransfer ? 'Трансфер' : `${rentalPeriod}`,
          car: carName,
          price: isTransfer ? 'Трансфер' : isIndividual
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
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-gray-200 bg-white p-5 shadow-lg",
        className
      )}
    >
      <Form {...form}>
        <form
          {...{
            toolname: "order_car_rental",
            tooldescription:
              "Заявка на аренду конкретного автомобиля в Бресте (Car1.by) с расчётом стоимости: имя, телефон и срок аренды в сутках. Менеджер свяжется с клиентом.",
          }}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-3"
        >
          {!isTransfer && (
            <div className="flex items-baseline justify-between gap-2 border-b border-gray-200 pb-3">
              <p className={cn("whitespace-nowrap font-bold leading-9 text-gray-800/90", isIndividual || !daily ? "text-xl" : "text-3xl")}>
                {isIndividual || !daily ? "Индивидуально" : `${daily} BYN`}
                {!isIndividual && !!daily && (
                  <span className="text-base font-normal text-gray-500"> / сутки</span>
                )}
              </p>
              <span className="whitespace-nowrap text-sm text-gray-500">{tier.label}</span>
            </div>
          )}
          <FormField
            name="username"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-gray-500 lg:text-sm">
                  Ваше имя
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Иван"
                    className="bg-gray-100 px-4 py-3 text-base text-gray-800/90"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            name="userphone"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-gray-500 lg:text-sm">
                  Телефон
                </FormLabel>
                <FormControl>
                  <Controller
                    name="userphone"
                    render={({ field: ctrl }) => (
                      <IntlTelInput
                        initialValue={field.value}
                        onChangeNumber={field.onChange}
                        inputProps={{ name: "userphone", ...{ toolparamdescription: "Телефон клиента в международном формате, например +375291234567" } }}
                        initOptions={{
                          initialCountry: "by",
                          containerClass:
                            "flex w-full rounded-xl border border-input shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 focus-visible:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 bg-gray-100 px-4 py-3 text-base text-gray-800/90",
                          nationalMode: false,
                          separateDialCode: true,
                          countrySearch: false,
                          loadUtils: () =>
                            import("public/tel-utils.mjs" as any),
                        }}
                      />
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {!isTransfer &&
          <FormField
            name="rentalPeriod"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-gray-500 lg:text-sm">
                  Количество суток аренды
                </FormLabel>
                <div className="flex items-stretch gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Меньше суток"
                    className="h-auto w-12 rounded-xl bg-gray-100 text-xl text-gray-800/90"
                    disabled={!(field.value > 1)}
                    onClick={() => field.onChange(Math.max(1, (field.value || 1) - 1))}
                  >
                    −
                  </Button>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      {...field}
                      min={1}
                      onChange={(e) => field.onChange(e.currentTarget.valueAsNumber)}
                      className="flex-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none bg-gray-100 px-4 py-3 text-center text-base text-gray-800/90"
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Больше суток"
                    className="h-auto w-12 rounded-xl bg-gray-100 text-xl text-gray-800/90"
                    onClick={() => field.onChange((Number.isFinite(field.value) ? field.value : 0) + 1)}
                  >
                    +
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />}

          {!isTransfer && (
            <ul className="grid grid-cols-4 gap-1 text-center">
              {tiers.map((t) => (
                <li
                  key={t.key}
                  className={cn(
                    "rounded-lg border px-1 py-2",
                    t.key === tier.key
                      ? "border-denim-300 bg-denim-300/10"
                      : "border-gray-200"
                  )}
                >
                  <p className="text-[11px] text-gray-500">{t.label} сут.</p>
                  <p className="text-sm font-semibold text-gray-800/90">
                    {t.key === "more_month" || !toNum(prices[t.key])
                      ? "дог."
                      : `${toNum(prices[t.key])}`}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-baseline justify-between gap-3 border-t border-gray-200 pt-3">
            {!isTransfer && <span className="text-sm text-gray-500">Итого</span>}
            <span className={cn("ml-auto font-bold text-gray-800/90", isIndividual ? "text-base" : "text-2xl")}>
              {isIndividual ? "рассчитаем индивидуально" : formatBYN(totalWithPledge)}
            </span>
          </div>

          <ConsentCheckbox className="text-gray-600" />

          <Button
            type="submit"
            className="w-full rounded-xl bg-denim-300 hover:bg-denim-300/80"
            size="md"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? "Отправляем..."
              : "Оставить заявку на аренду"}
          </Button>

          <div className="grid grid-cols-3 gap-3 mb-1">
            <IconButton
              label="Позвонить"
              icon={PhoneIcon}
              link={options.viber}
              className="hover:bg-[#7953FD]"
            />
            <IconButton
              label="WhatsApp"
              icon={WhatsAppIcon}
              link={options.wa}
              className="hover:bg-[#23C741]"
            />
            <IconButton
              label="Telegram"
              icon={TelegramIcon}
              link={options.telegram}
              className="hover:bg-[#24A1DE]"
            />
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
      <div className="bg-denim-100 rounded-xl px-4 py-2 lg:py-2 text-sm lg:text-md flex items-center justify-between">
        <span className="text-denim-800">{value}</span>
      </div>
    </div>
  );
}

function IconButton({
  label,
  icon: Icon,
  className,
  link,
}: {
  label: string;
  icon: any;
  className?: string;
  link: string;
}) {
  return (
    <a
      href={link}
      className={cn(
        "group bg-gray-100 rounded-xl py-3 flex items-center justify-center gap-2 transition-colors",
        className
      )}
    >
      <Icon className="size-5 text-gray-800/90 fill-current group-hover:text-white" />
      <span className="sr-only">{label}</span>
    </a>
  );
}
