import { toHex, type Paint } from "./mascot-paint.util";

interface Name {
  firstName: string;
  lastName: string;
  patronymic?: string;
}

export interface AvatarStyle {
  id: string;
  tint: Paint;
  backdrop: Paint | null;
}

function normalize(part = "") {
  return part.normalize("NFC").trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
}

// У каждого признака свой ключ. Добавление нового признака не сдвигает старые.
function variant(name: string, trait: string, count: number) {
  let hash = 2166136261;
  for (const letter of trait + "|" + name) {
    hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) % count;
}

export function personalMascot({ firstName, lastName, patronymic }: Name): AvatarStyle {
  const name = [lastName, firstName, patronymic].map(normalize).join("|");
  const pick = (trait: string, count: number) => variant(name, trait, count);

  // Фиксируем первый набор силуэтов, чтобы пополнение каталога не меняло аватары.
  const id = "mono-" + pick("shape", 32);
  const hue = pick("hue", 360);
  const accent = (hue + [30, 150, 180, 210, 330][pick("harmony", 5)]) % 360;
  const shift = 20 + pick("spread", 46);
  const angle = 45 * pick("angle", 8);
  const light = pick("light", 2) === 1;
  const color = (degrees: number, saturation: number, value: number) =>
    toHex({ hue: degrees % 360, saturation, value });

  // Разносим яркость двух слоёв, чтобы лицо читалось на обоих концах градиента.
  const tint = {
    start: color(accent, light ? 0.48 : 0.03, light ? 0.15 : 1),
    end: color(accent + shift, light ? 0.78 : 0.22, light ? 0.32 : 1),
    angle: (angle + 90) % 360,
  };
  const backdrop = {
    start: color(hue, light ? 0.18 : 0.52, light ? 1 : 0.44),
    end: color(hue + shift, light ? 0.44 : 0.8, light ? 0.96 : 0.23),
    angle,
  };
  return { id, tint, backdrop };
}

function samePaint(a: Paint | null, b: Paint | null) {
  if (!a || !b || typeof a === "string" || typeof b === "string") return a === b;
  return a.start === b.start && a.end === b.end && a.angle === b.angle;
}

export function sameAvatar(a: AvatarStyle, b: AvatarStyle) {
  return a.id === b.id && samePaint(a.tint, b.tint) && samePaint(a.backdrop, b.backdrop);
}
