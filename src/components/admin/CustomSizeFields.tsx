"use client";

import type { CustomSizeDraft, CustomSizeFieldsProps } from "@/types/admin";
import type { CustomSize, SizeUnit } from "@/types/product";
import { customSizeExtra, customSizeProblem, sizeNumber } from "@/utils/pricing";
import { formatCedi } from "@/utils/format";
import Switch from "./Switch";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";

export const UNITS: Record<SizeUnit, { label: string; short: string; square: string; area: string; rate: string }> = {
  ft: { label: "Feet", short: "ft", square: "square foot", area: "sq ft", rate: "Price per sq ft" },
  in: { label: "Inches", short: "in", square: "square inch", area: "sq in", rate: "Price per sq in" },
  cm: { label: "Centimetres", short: "cm", square: "square centimetre", area: "cm²", rate: "Price per cm²" },
};

/* used when switching on for a product that had no custom sizes */
export const CUSTOM_SIZE_DEFAULTS: CustomSizeDraft = { on: false, unit: "ft", rate: "18", minW: "2", minH: "1", maxW: "30", maxH: "8" };

export const toCustomSizeDraft = (cs: CustomSize | null | undefined): CustomSizeDraft =>
  cs
    ? { on: true, unit: cs.unit, rate: String(cs.rate), minW: String(cs.minW), minH: String(cs.minH), maxW: String(cs.maxW), maxH: String(cs.maxH) }
    : CUSTOM_SIZE_DEFAULTS;

/* The draft as numbers, each pair turned landscape (width the long side) */
export function readCustomSize(d: CustomSizeDraft): CustomSize {
  const n = (s: string) => (s.trim() === "" ? NaN : Number(s));
  const [minW, minH] = [n(d.minW), n(d.minH)];
  const [maxW, maxH] = [n(d.maxW), n(d.maxH)];
  return {
    unit: d.unit,
    rate: n(d.rate),
    minW: minW < minH ? minH : minW,
    minH: minW < minH ? minW : minH,
    maxW: maxW < maxH ? maxH : maxW,
    maxH: maxW < maxH ? maxW : maxH,
  };
}

/* Problems keyed by field id suffix; empty when the numbers can be saved */
export function customSizeErrors(cs: CustomSize): Record<string, string> {
  const out: Record<string, string> = {};
  const positive = (v: number) => Number.isFinite(v) && v > 0;
  if (!positive(cs.rate)) out.csRate = "Enter a price above zero.";
  if (!positive(cs.minW)) out.csMinW = "Enter a width above zero.";
  if (!positive(cs.minH)) out.csMinH = "Enter a height above zero.";
  if (!positive(cs.maxW)) out.csMaxW = "Enter a width above zero.";
  if (!positive(cs.maxH)) out.csMaxH = "Enter a height above zero.";
  if (!out.csMinW && !out.csMaxW && cs.minW > cs.maxW) out.csMaxW = "The largest width can't be below the smallest.";
  if (!out.csMinH && !out.csMaxH && cs.minH > cs.maxH) out.csMaxH = "The largest height can't be below the smallest.";
  return out;
}

/* halfway sizes rounded to a step that reads well */
function nice(n: number, unit: SizeUnit) {
  const step = unit === "cm" ? (n >= 100 ? 10 : n >= 20 ? 5 : 1) : n >= 10 ? 1 : 0.5;
  return Math.round(n / step) * step;
}

/* a size about halfway between the smallest and largest, or null while the numbers can't be saved */
function middleSize(cs: CustomSize) {
  if (Object.keys(customSizeErrors(cs)).length) return null;
  const w = Math.min(cs.maxW, Math.max(cs.minW, nice((cs.minW + cs.maxW) / 2, cs.unit)));
  const h = Math.min(cs.maxH, Math.max(cs.minH, nice((cs.minH + cs.maxH) / 2, cs.unit)));
  return customSizeProblem(cs, w, h) ? null : { w, h };
}

function example(cs: CustomSize, price: number) {
  const size = price > 0 ? middleSize(cs) : null;
  return size && { ...size, total: Math.round((price + customSizeExtra(cs, size.w, size.h)) * 100) / 100 };
}

/* the rate worked through on one size, with the shop's maths (customSizeExtra), e.g. 23 sq ft above the smallest adds GH₵ 414 */
function rateExample(cs: CustomSize) {
  const size = middleSize(cs);
  if (!size) return null;
  const above = Math.round((size.w * size.h - cs.minW * cs.minH) * 100) / 100;
  return above > 0 ? { ...size, above, adds: customSizeExtra(cs, size.w, size.h) } : null;
}

/* The product editor's "Custom sizes" section */
export default function CustomSizeFields({ id, value, onChange, errors, price }: CustomSizeFieldsProps) {
  const unit = UNITS[value.unit];
  const sample = value.on ? example(readCustomSize(value), price) : null;
  const read = value.on ? readCustomSize(value) : null;
  const worked = read ? rateExample(read) : null;

  const field = (key: "csMinW" | "csMinH" | "csMaxW" | "csMaxH", prop: "minW" | "minH" | "maxW" | "maxH", label: string) => (
    <div className="min-w-0 flex-1">
      <label htmlFor={`${id}-${key}`} className="mb-1 block text-[14px] text-graphite">
        {label}
      </label>
      <div className="flex">
        <input
          id={`${id}-${key}`}
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={value[prop]}
          onChange={(e) => onChange({ [prop]: e.target.value })}
          aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
          className={`${input} min-w-0 rounded-r-none`}
        />
        <span aria-hidden className="flex items-center rounded-r-md border border-l-0 border-line bg-paper px-2.5 text-[15px] text-graphite">
          {unit.short}
        </span>
      </div>
      {errors[key] && (
        <p id={`${id}-${key}-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <fieldset id={`${id}-customSize`} tabIndex={-1} className="min-w-0 rounded-md bg-white px-5 pt-4 pb-5 ring-1 ring-line outline-none">
      <legend className="float-left mb-1 w-full text-[17px] font-bold">Custom sizes</legend>
      <p className="clear-both mb-4 text-[15px] text-graphite">Shoppers type their own width and height, and the price works itself out from the area.</p>

      <label className="flex w-fit cursor-pointer items-center gap-3 text-[15px] font-semibold">
        <Switch checked={value.on} onChange={(on) => onChange({ on })} label="Let customers type their own size" />
        Let customers type their own size
      </label>

      {value.on && (
        <div className="mt-5 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-csUnit`} className="mb-1.5 block text-[15px] font-semibold">
                Unit
              </label>
              <select id={`${id}-csUnit`} value={value.unit} onChange={(e) => onChange({ unit: e.target.value as SizeUnit })} className={input}>
                {(Object.keys(UNITS) as SizeUnit[]).map((u) => (
                  <option key={u} value={u}>
                    {UNITS[u].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-csRate`} className="mb-1.5 block text-[15px] font-semibold">
                {unit.rate}
              </label>
              <div className="flex">
                <span aria-hidden className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] text-graphite">
                  GH₵
                </span>
                <input
                  id={`${id}-csRate`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.001"
                  value={value.rate}
                  onChange={(e) => onChange({ rate: e.target.value })}
                  aria-invalid={!!errors.csRate}
                  aria-describedby={errors.csRate ? `${id}-csRate-error` : worked ? `${id}-csRateExample ${id}-csHelp` : `${id}-csHelp`}
                  className={`${input} min-w-0 rounded-l-none`}
                />
              </div>
              {errors.csRate && (
                <p id={`${id}-csRate-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
                  {errors.csRate}
                </p>
              )}
              {!errors.csRate && worked && read && (
                <p id={`${id}-csRateExample`} className="mt-1.5 text-[14px] text-graphite">
                  Example: {sizeNumber(worked.w)} × {sizeNumber(worked.h)} {unit.short} is {sizeNumber(worked.above)} {unit.area} above the smallest size (
                  {sizeNumber(read.minW)} × {sizeNumber(read.minH)} {unit.short}), so it adds {formatCedi(worked.adds)} to the base price.
                </p>
              )}
            </div>
          </div>

          <p id={`${id}-csHelp`} className="text-[15px] text-graphite">
            The product price covers the smallest size. Each extra {unit.square} adds this amount. Shoppers can turn the size either way round.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-[15px] font-semibold">Smallest size</legend>
              <div className="flex items-start gap-2">
                {field("csMinW", "minW", "Width")}
                <span aria-hidden className="mt-9 text-graphite">×</span>
                {field("csMinH", "minH", "Height")}
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-[15px] font-semibold">Largest size</legend>
              <div className="flex items-start gap-2">
                {field("csMaxW", "maxW", "Width")}
                <span aria-hidden className="mt-9 text-graphite">×</span>
                {field("csMaxH", "maxH", "Height")}
              </div>
            </fieldset>
          </div>

          {sample && (
            <p className="rounded-md bg-paper px-3 py-2 text-[15px]">
              A {sizeNumber(sample.w)} × {sizeNumber(sample.h)} {unit.short} size would cost <span className="font-semibold">{formatCedi(sample.total)}</span> before options and quantity
              discounts.
            </p>
          )}
        </div>
      )}

      {errors.customSize && (
        <p id={`${id}-customSize-error`} className="mt-3 text-[14px] font-semibold text-[#c8102e]">
          {errors.customSize}
        </p>
      )}
    </fieldset>
  );
}
