import { useState } from "react";
import { mascotColors, paintCss, type Paint } from "../helpers/mascot-paint.util";
import { back } from "../libs/bottom-sheet";
import { useText } from "../stores/preferences.store";
import { Picture } from "./Picture";
import { ColorField } from "./ColorField";

const presets = [
  ["#ffda82", "#ff5289"],
  ["#ffacdd", "#8055ff"],
  ["#97edff", "#5651fa"],
  ["#83ffca", "#0093b8"],
  ["#fff6a3", "#70da65"],
  ["#fff5e3", "#df9f78"],
  ["#9ca9bf", "#232738"],
].map(([start, end]) => ({ start, end, angle: 135 }));

interface Props {
  id: string;
  initial: Paint;
  initialBackdrop: Paint | null;
  onApply: (paint: Paint, backdrop: Paint | null) => void;
}

type Mode = "auto" | "solid" | "gradient";

function draftOf(paint: Paint | null, base: string) {
  const start = paint ?? base;
  const mode: Mode = paint === null ? "auto" : typeof paint === "string" ? "solid" : "gradient";
  return {
    mode,
    colors:
      typeof start === "string"
        ? { start, end: start === "#8055ff" ? "#ffacdd" : "#8055ff", angle: 135 }
        : start,
  };
}

function valueOf(draft: ReturnType<typeof draftOf>) {
  return draft.mode === "gradient" ? draft.colors : draft.colors.start;
}

export function MascotPaintEditor({ id, initial, initialBackdrop, onApply }: Props) {
  const t = useText();
  const [layer, setLayer] = useState<"mascot" | "background">("mascot");
  const [mascot, setMascot] = useState(() => draftOf(initial, "#ffffff"));
  const [background, setBackground] = useState(() =>
    draftOf(initialBackdrop, mascotColors(initial).base),
  );
  const [stop, setStop] = useState<"start" | "end">("start");
  const [revision, setRevision] = useState(0);
  const tint = valueOf(mascot);
  const backdrop = background.mode === "auto" ? null : valueOf(background);
  const base = backdrop ?? mascotColors(tint).base;
  const { mode, colors } = layer === "mascot" ? mascot : background;
  const setDraft = layer === "mascot" ? setMascot : setBackground;
  const gradient = mode === "gradient";

  function setColors(next: typeof colors) {
    setDraft((current) => ({ ...current, colors: next }));
  }

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3 text-foreground">
      <div className="flex items-center gap-3">
        <span className="size-16 shrink-0">
          <Picture kind="avatars" id={id} tint={tint} backdrop={backdrop} />
        </span>
        {(["mascot", "background"] as const).map((target) => (
          <button
            key={target}
            aria-pressed={layer === target}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-sheet-card text-sm font-medium aria-pressed:bg-selected aria-pressed:text-on-selected"
            onClick={() => {
              setLayer(target);
              setStop("start");
            }}
          >
            <span
              className="size-5 rounded-full ring-1 ring-current/20"
              style={{ background: paintCss(target === "mascot" ? tint : base) }}
            />
            {target === "mascot" ? t("Маскот", "Mascot") : t("Фон", "Background")}
          </button>
        ))}
      </div>
      <div className="flex rounded-2xl bg-sheet-card p-1">
        {(["auto", "solid", "gradient"] as const).map((option) => {
          if (option === "auto" && layer === "mascot") return null;
          return (
            <button
              key={option}
              aria-pressed={mode === option}
              onClick={() => {
                setDraft((current) => ({ ...current, mode: option }));
                setStop("start");
              }}
              className="min-h-10 flex-1 rounded-xl text-sm font-medium aria-pressed:bg-selected aria-pressed:text-on-selected"
            >
              {option === "auto"
                ? t("Авто", "Auto")
                : option === "gradient"
                  ? t("Градиент", "Gradient")
                  : t("Цвет", "Solid")}
            </button>
          );
        })}
      </div>
      {mode === "auto" && (
        <div className="grid justify-items-center gap-4 py-4">
          <span className="size-28">
            <Picture kind="avatars" id={id} tint={tint} />
          </span>
          <p className="text-center text-sm text-secondary">
            {t("Фон подбирается под цвет маскота", "The background adapts to the mascot color")}
          </p>
        </div>
      )}
      {gradient && (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between">
            {presets.map((preset, index) => (
              <button
                key={preset.start}
                aria-label={t("Градиент", "Gradient") + " " + (index + 1)}
                className="grid size-11 place-items-center"
                onClick={() => {
                  setColors(preset);
                  setStop("start");
                  setRevision((v) => v + 1);
                }}
              >
                <span className="size-8 rounded-full" style={{ background: paintCss(preset) }} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div
              className="relative mx-2 flex h-7 flex-1 items-center justify-between rounded-full"
              style={{ background: paintCss({ ...colors, angle: 90 }) }}
            >
              {(["start", "end"] as const).map((key) => (
                <button
                  key={key}
                  aria-pressed={stop === key}
                  aria-label={
                    key === "start"
                      ? t("Первый цвет", "First color")
                      : t("Второй цвет", "Second color")
                  }
                  onClick={() => setStop(key)}
                  className="group -mx-4 grid size-11 place-items-center"
                >
                  <span
                    className="size-7 rounded-full border-[3px] border-white shadow-md group-aria-pressed:ring-2 group-aria-pressed:ring-foreground group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-[var(--sheet-bg,#161617)]"
                    style={{ backgroundColor: colors[key] }}
                  />
                </button>
              ))}
            </div>
            <button
              className="ml-1 h-11 min-w-16 rounded-xl bg-sheet-card text-sm tabular-nums"
              aria-label={t("Повернуть градиент", "Rotate gradient") + " " + colors.angle + "°"}
              onClick={() => setColors({ ...colors, angle: (colors.angle + 45) % 360 })}
            >
              <span
                aria-hidden
                className="mr-1 inline-block"
                style={{ transform: `rotate(${colors.angle}deg)` }}
              >
                ↑
              </span>
              {colors.angle}°
            </button>
          </div>
        </div>
      )}
      {mode !== "auto" && (
        <ColorField
          key={layer + stop + revision}
          initial={colors[stop]}
          onChange={(hex) => setColors({ ...colors, [stop]: hex })}
        />
      )}
      <button
        className="mb-1 min-h-12 rounded-2xl bg-selected font-semibold text-on-selected"
        onClick={() => {
          onApply(tint, backdrop);
          back();
        }}
      >
        {t("Применить", "Apply")}
      </button>
    </div>
  );
}
