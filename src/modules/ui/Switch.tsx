import "./switch.css";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function Switch({ checked, onChange }: Props) {
  return (
    <input
      type="checkbox"
      role="switch"
      className="app-switch"
      checked={checked}
      onChange={(event) => onChange(event.currentTarget.checked)}
    />
  );
}
