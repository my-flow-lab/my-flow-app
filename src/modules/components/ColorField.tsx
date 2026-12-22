import { useState, type PointerEvent } from "react";
import { fromHex, normalizeHex, toHex, type Hsv } from "../helpers/mascot-paint.util";
import { useText } from "../stores/preferences.store";

interface Props {
  initial: string;
  onChange: (hex: string) => void;
}

export function ColorField({ initial, onChange }: Props) {
  const t = useText();
  const [color, setColor] = useState(() => fromHex(initial));
  const [text, setText] = useState(initial.slice(1).toUpperCase());
  const hex = toHex(color);

  function update(next: Hsv) {
    const value = toHex(next);
    setColor(next);
    setText(value.slice(1).toUpperCase());
    onChange(value);
  }

  function sample(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    update({
      ...color,
      saturation: clamp((event.clientX - rect.left) / rect.width),
      value: clamp((rect.bottom - event.clientY) / rect.height),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className="relative h-[clamp(128px,24dvh,220px)] touch-none cursor-crosshair rounded-2xl"
        style={{
          background: `linear-gradient(transparent, black), linear-gradient(90deg,white,transparent), hsl(${color.hue} 100% 50%)`,
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          sample(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) sample(event);
        }}
      >
        <span
          className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_1px_5px_#0008]"
          style={{
            left: color.saturation * 100 + "%",
            top: (1 - color.value) * 100 + "%",
            backgroundColor: hex,
          }}
        />
      </div>
      <div className="relative flex h-11 items-center">
        <span className="absolute h-4 w-full rounded-full bg-[linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]" />
        <input
          type="range"
          min="0"
          max="360"
          aria-label={t("Оттенок", "Hue")}
          value={Math.round(color.hue)}
          onChange={(event) => update({ ...color, hue: event.target.valueAsNumber })}
          className="relative h-full w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:shadow-[0_1px_5px_#0006]"
        />
      </div>
      <label className="flex h-12 items-center gap-3 rounded-2xl bg-sheet-card px-4 font-mono">
        <span className="size-6 rounded-lg" style={{ backgroundColor: hex }} />
        <span className="text-sm text-secondary">HEX</span>
        <span className="ml-auto">#</span>
        <input
          aria-label="HEX"
          autoComplete="off"
          spellCheck={false}
          value={text}
          maxLength={7}
          className="-ml-2 w-[7ch] select-text uppercase"
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const input = event.target.value.replace(/^#/, "");
            if (!/^[a-f\d]{0,6}$/i.test(input)) return;
            setText(input);
            const parsed = normalizeHex(input);
            if (parsed) {
              setColor(fromHex(parsed, color.hue));
              onChange(parsed);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          onBlur={() => setText(hex.slice(1).toUpperCase())}
        />
      </label>
    </div>
  );
}
