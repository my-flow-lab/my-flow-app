import { refreshDiary } from "../../state";

export function RetryGrades({ message }: { message: string }) {
  return (
    <button className="rounded-2xl bg-card p-4 text-left" onClick={() => void refreshDiary()}>
      {message} · Повторить
    </button>
  );
}
