"use client";

import { useId, useState } from "react";
import OptionField from "./OptionField";
import type { SizeFieldProps } from "@/types/product";
import { formatCedi } from "@/utils/format";
import { CUSTOM_PREFIX, customSizeExtra, customSizeProblem, customSizeValue, isCustomValue, sizeNumber } from "@/utils/pricing";

/* a pressed switch button: light blue with a blue edge, like a chosen option */
const modeButton =
  "cursor-pointer rounded-md border border-line bg-white px-3 py-3 text-[15px] font-semibold transition-colors hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan aria-pressed:border-cyan-ink aria-pressed:bg-cyan/10 aria-pressed:shadow-[inset_0_0_0_1px_var(--color-cyan-ink)]";

/* a typed number, or NaN when the box is empty */
const typed = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

/* The size option with a "Standard sizes | Custom size" switch. In custom mode the shopper types a
   width and height; the selection gets "custom:4x2.5ft", which the price helpers read. */
export default function SizeField({ product, group, value, onChange, selection, checked }: SizeFieldProps) {
  const cs = product.customSize!;
  const id = useId();
  const custom = isCustomValue(value);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  /* set once the shopper leaves a box they typed in, so the message doesn't flash up mid-typing */
  const [touched, setTouched] = useState(false);
  /* the standard choice to go back to */
  const [lastStandard, setLastStandard] = useState(() => (group ? (group.required ? "" : group.choices[0].id) : ""));

  const w = typed(width);
  const h = typed(height);
  const problem = customSizeProblem(cs, w, h);
  const showProblem = custom && problem !== null && (checked || touched);
  const extra = problem ? 0 : customSizeExtra(cs, w, h);
  const unit = cs.unit;
  const label = group?.label ?? "Size";
  const standardSpec = product.specs.find((s) => s.label.toLowerCase() === "size")?.value;

  const write = (wText: string, hText: string) => {
    const a = typed(wText);
    const b = typed(hText);
    onChange(Number.isFinite(a) && Number.isFinite(b) ? customSizeValue(a, b, unit) : CUSTOM_PREFIX);
  };

  const toCustom = () => {
    if (custom) return;
    setLastStandard(value ?? "");
    write(width, height);
  };

  const toStandard = () => {
    if (!custom) return;
    onChange(lastStandard);
  };

  const describedBy = [`${id}-hint`, showProblem ? `${id}-error` : ""].filter(Boolean).join(" ");
  const input = `h-14 w-full rounded-md border bg-white px-4 text-[16px] outline-none transition-colors hover:border-ink/40 focus:border-cyan-ink focus:ring-2 focus:ring-cyan/30 ${showProblem ? "border-[#c8102e]" : "border-line"}`;

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-3 text-[16px] font-semibold">
        {label}
      </p>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button type="button" aria-pressed={!custom} onClick={toStandard} className={modeButton}>
          Standard sizes
        </button>
        <button type="button" aria-pressed={custom} onClick={toCustom} className={modeButton}>
          Custom size
        </button>
      </div>

      {!custom &&
        (group ? (
          <OptionField group={group} value={value ?? ""} onChange={onChange} selection={selection} hideLabel />
        ) : (
          <p className="text-[15px]">
            Standard size{standardSpec ? <>: <span className="font-semibold">{standardSpec}</span></> : null}
          </p>
        ))}

      {custom && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["w", `Width (${unit})`, width, setWidth],
                ["h", `Height (${unit})`, height, setHeight],
              ] as const
            ).map(([side, text, current, set]) => (
              <div key={side}>
                <label htmlFor={`${id}-${side}`} className="mb-2 block text-[14px] text-graphite">
                  {text}
                </label>
                <input
                  id={`${id}-${side}`}
                  name={side === "w" ? "custom-width" : "custom-height"}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={current}
                  aria-invalid={showProblem || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    set(e.target.value);
                    if (side === "w") write(e.target.value, height);
                    else write(width, e.target.value);
                  }}
                  onBlur={() => {
                    if (width || height) setTouched(true);
                  }}
                  className={input}
                />
              </div>
            ))}
          </div>
          <p id={`${id}-hint`} className="mt-2 text-[14px] text-graphite">
            From {sizeNumber(cs.minW)} × {sizeNumber(cs.minH)} {unit} up to {sizeNumber(cs.maxW)} × {sizeNumber(cs.maxH)} {unit}
          </p>
          <div aria-live="polite">
            {showProblem && (
              <p id={`${id}-error`} className="mt-2 text-[14px] font-semibold text-[#c8102e]">
                {problem}
              </p>
            )}
            {!problem && (
              <p className="mt-2 text-[14px] font-semibold text-cyan-ink">
                {sizeNumber(w)} × {sizeNumber(h)} {unit} {extra > 0 ? `adds +${formatCedi(extra)}` : "is included in the price"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
