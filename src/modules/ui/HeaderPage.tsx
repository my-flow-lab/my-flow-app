import { useText } from "../stores/preferences.store";
import { AltArrowLeftIcon } from "@solar-icons/react/outline/alt-arrow-left";
import { useLocation, useNavigate } from "react-router";
import { LogoSVG } from "../../assets/LogoSVG";

type Props = {
  name: string;
  subname?: string;
  rightContent?: React.ReactNode;
  backTo?: string;
  showLogo?: boolean;
};

export function HeaderPage({ name, subname, rightContent, backTo, showLogo = true }: Props) {
  const t = useText();
  const navigate = useNavigate();
  const { state } = useLocation();

  function goBack() {
    if (!backTo) return;
    if (state?.from === backTo) navigate(-1);
    else navigate(backTo, { replace: true });
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {backTo ? (
          <button
            type="button"
            onClick={goBack}
            aria-label={t("Назад", "Back")}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-2xl active:bg-card-pressed"
          >
            <AltArrowLeftIcon size={26} />
          </button>
        ) : (
          showLogo && <LogoSVG size={28} />
        )}
        <div>
          <h1 className="font-bold">{name}</h1>
          {subname && <p className="text-sm text-secondary">{subname}</p>}
        </div>
      </div>
      {rightContent}
    </header>
  );
}
