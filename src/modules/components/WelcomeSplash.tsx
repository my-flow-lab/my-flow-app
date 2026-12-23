import { Capacitor, registerPlugin } from "@capacitor/core";
import { useEffect, useRef, useState } from "react";
import type { AnimationItem } from "lottie-web";
import welcome from "../../../android/app/src/main/assets/welcome.json";

const splash = registerPlugin<{
  isVisible(): Promise<{ visible: boolean }>;
  hide(options: { fadeOutDuration: number }): Promise<void>;
}>("AnimatedSplash");

const replayEvent = "potok:welcome";
export function replayWelcome() {
  window.dispatchEvent(new Event(replayEvent));
}

export function WelcomeSplash() {
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<"playing" | "leaving" | "hidden">("playing");
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function replay() {
      setPhase("playing");
      setRun((value) => value + 1);
    }
    window.addEventListener(replayEvent, replay);
    return () => window.removeEventListener(replayEvent, replay);
  }, []);

  useEffect(() => {
    const native = run === 0 && Capacitor.isPluginAvailable("AnimatedSplash");
    let disposed = false;
    let animation: AnimationItem | undefined;
    let exitTimer: number | undefined;
    let nativeTimer: number | undefined;
    function hideNative() {
      if (native) void splash.hide({ fadeOutDuration: 0 }).catch(() => {});
    }
    function finish() {
      if (disposed) return;
      setPhase("leaving");
      exitTimer = window.setTimeout(() => setPhase("hidden"), 200);
    }
    async function play() {
      if (run === 0 && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        hideNative();
        setPhase("hidden");
        return;
      }
      if (native) {
        const state = await Promise.race([
          splash.isVisible().catch(() => null),
          new Promise<null>((resolve) => {
            nativeTimer = window.setTimeout(() => resolve(null), 300);
          }),
        ]);
        if (disposed) return;
        if (state?.visible) {
          setPhase("hidden");
          return;
        }
        hideNative();
      }
      const { default: player } = await import("lottie-web/build/player/lottie_light");
      if (disposed || !container.current) return;
      animation = player.loadAnimation({
        container: container.current,
        renderer: "svg",
        loop: false,
        autoplay: false,
        animationData: structuredClone(welcome),
      });
      animation.addEventListener("complete", finish);
      animation.addEventListener("data_failed", finish);
      animation.play();
    }
    const safety = window.setTimeout(() => {
      hideNative();
      setPhase("hidden");
    }, 3500);
    void play().catch(finish);
    return () => {
      disposed = true;
      window.clearTimeout(nativeTimer);
      window.clearTimeout(safety);
      window.clearTimeout(exitTimer);
      animation?.destroy();
    };
  }, [run]);

  if (phase === "hidden") return null;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] grid place-items-center transition-opacity duration-200 motion-reduce:transition-none"
      style={{ backgroundColor: "#101114", opacity: phase === "leaving" ? 0 : 1 }}
    >
      <div key={run} ref={container} className="aspect-square w-full max-w-[440px]" />
    </div>
  );
}
