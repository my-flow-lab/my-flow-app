// Keep solid colors as HEX strings so existing profiles need no migration.
export type Paint = string | { start: string; end: string; angle: number };

export interface Hsv {
  hue: number;
  saturation: number;
  value: number;
}

export function paintCss(paint: Paint) {
  if (typeof paint === "string") return paint;
  return `linear-gradient(${paint.angle}deg, ${paint.start}, ${paint.end})`;
}

export function normalizeHex(input: string) {
  const hex = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[\da-f]{3}$/.test(hex)) return "#" + [...hex].map((char) => char + char).join("");
  return /^[\da-f]{6}$/.test(hex) ? "#" + hex : null;
}

function channels(hex: string) {
  const rgb = parseInt(hex.slice(1), 16);
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
}

export function fromHex(hex: string, previousHue = 0): Hsv {
  const [red, green, blue] = channels(hex);
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  // Grays have no hue. Keep the handle where the user left it.
  if (!delta) return { hue: previousHue, saturation: 0, value: max / 255 };

  const sector =
    max === red
      ? (green - blue) / delta
      : max === green
        ? 2 + (blue - red) / delta
        : 4 + (red - green) / delta;
  return { hue: (sector * 60 + 360) % 360, saturation: delta / max, value: max / 255 };
}

export function toHex({ hue, saturation, value }: Hsv) {
  const channel = (offset: number) => {
    const position = (offset + hue / 60) % 6;
    const intensity = value * (1 - saturation * Math.max(0, Math.min(position, 4 - position, 1)));
    return Math.round(intensity * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return "#" + channel(5) + channel(3) + channel(1);
}

function brightness(hex: string) {
  const [red, green, blue] = channels(hex);
  return red * 0.299 + green * 0.587 + blue * 0.114;
}

function invert(hex: string) {
  return "#" + (parseInt(hex.slice(1), 16) ^ 0xffffff).toString(16).padStart(6, "0");
}

export function mascotColors(paint: Paint = "#ffffff") {
  const solid = typeof paint === "string";
  const lightness = solid
    ? brightness(paint)
    : (brightness(paint.start) + brightness(paint.end)) / 2;
  const dark = lightness < 120;
  // The legacy sprite uses black as transparent. On a light base its entire layer
  // is inverted, so compensate both color stops before applying the filter.
  const ink = !dark
    ? paint
    : solid
      ? invert(paint)
      : { ...paint, start: invert(paint.start), end: invert(paint.end) };
  return { base: dark ? "#efeff1" : "#242426", dark, ink };
}
