import { paintCss, type Paint } from "../helpers/mascot-paint.util";
import { type Kind, source, mascotColors } from "../helpers/profile-images.util";

export function Picture({
  kind,
  id,
  initials,
  tint,
  backdrop,
}: {
  kind: Kind;
  id: string;
  initials?: string;
  tint?: Paint;
  backdrop?: Paint | null;
}) {
  if (kind === "avatars" && id.startsWith("data:image/jpeg;base64,")) {
    return <img src={id} alt="" className="size-full object-cover" />;
  }
  if (kind === "avatars" && id.startsWith("mono-")) {
    const index = Number(id.slice(5));
    const { base, ink, dark } = mascotColors(tint);

    if (index >= 16) {
      const mask = `url(/mascots/${index}.svg) center / contain no-repeat`;
      return (
        <span
          aria-hidden="true"
          className="grid size-full place-items-center rounded-full"
          style={{ background: paintCss(backdrop ?? base) }}
        >
          <span
            className="size-[84%]"
            style={{ background: paintCss(tint ?? "#ffffff"), mask, WebkitMask: mask }}
          />
        </span>
      );
    }

    // The 1254px sprite has 300px cells with a small outer margin.
    const x = 25 + (index % 4) * 300;
    const y = 30 + Math.floor(index / 4) * 300;
    if (backdrop) {
      // Use the sprite's brightness as opacity so the facial cutouts show the actual background.
      return (
        <span
          aria-hidden
          className="grid size-full place-items-center overflow-hidden rounded-full"
          style={{ background: paintCss(backdrop) }}
        >
          <span
            className="size-[80%]"
            style={{
              background: paintCss(tint ?? "#ffffff"),
              maskImage: "url(/mascots.png)",
              maskMode: "luminance",
              maskSize: "418% 418%",
              maskPosition: (x / 954) * 100 + "% " + (y / 954) * 100 + "%",
              maskRepeat: "no-repeat",
            }}
          />
        </span>
      );
    }
    return (
      <span
        aria-hidden
        className="isolate grid size-full place-items-center overflow-hidden rounded-full"
        style={{ backgroundColor: base }}
      >
        <span
          className="size-[80%]"
          style={{
            filter: dark ? "invert(1)" : undefined,
            mixBlendMode: dark ? "multiply" : "screen",
            backgroundColor: typeof ink === "string" ? ink : undefined,
            backgroundBlendMode: "multiply",
            backgroundImage:
              typeof ink === "string" ? "url(/mascots.png)" : "url(/mascots.png), " + paintCss(ink),
            backgroundSize: "418% 418%, 100% 100%",
            backgroundPosition: (x / 954) * 100 + "% " + (y / 954) * 100 + "%",
          }}
        />
      </span>
    );
  }
  const src = source(kind, id);
  return src ? <img src={src} alt="" className="size-full object-cover" /> : <>{initials}</>;
}
