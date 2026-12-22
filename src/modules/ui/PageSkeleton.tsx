import { LogoSVG } from "../../assets/LogoSVG";
import "./page-skeleton.css";

function Bar({ className = "" }: { className?: string }) {
  return <div className={`skeleton-bar ${className}`} />;
}

export function NewsSkeleton() {
  return (
    <div role="status" aria-label="Загружаем объявления" className="page-skeleton space-y-3">
      {[0, 1].map((key) => (
        <div key={key} className="space-y-3 rounded-2xl bg-card p-4">
          <Bar className="h-3 w-32" />
          <Bar className="h-4 w-11/12" />
          <Bar className="h-4 w-2/3" />
          <div className="grid aspect-video place-items-center rounded-xl bg-foreground/5">
            <span className="opacity-20">
              <LogoSVG size={44} />
            </span>
          </div>
          <Bar className="h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

export function GradeSkeleton({ chart = false }: { chart?: boolean }) {
  return (
    <div role="status" aria-label="Загружаем оценки" className="page-skeleton grid gap-3">
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-4">
        {[0, 1].map((key) => (
          <div key={key} className="space-y-3">
            <Bar className="h-3 w-2/3" />
            <Bar className="h-6 w-14" />
          </div>
        ))}
      </div>
      {chart && (
        <div className="space-y-4 rounded-2xl bg-card p-4">
          <Bar className="h-4 w-36" />
          <svg
            aria-hidden
            viewBox="0 0 300 130"
            preserveAspectRatio="none"
            className="h-[18dvh] w-full text-foreground/20"
          >
            {[8, 46, 84, 122].map((y) => (
              <path
                key={y}
                d={"M0 " + y + " h300"}
                stroke="currentColor"
                strokeDasharray="3 6"
                opacity=".5"
              />
            ))}
            <path
              className="skeleton-graph"
              pathLength="1"
              d="M1 97 C36 97 36 58 76 58 S120 78 151 78 S196 33 230 33 S266 44 299 15"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      )}
      {Array.from({ length: chart ? 1 : 3 }, (_, i) => (
        <div key={i} className="space-y-3 rounded-2xl bg-card p-4">
          <Bar className="h-4 w-3/4" />
          <div className="flex gap-2">
            {[0, 1, 2, 3, 4].map((key) => (
              <Bar key={key} className="size-9 !rounded-xl" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
