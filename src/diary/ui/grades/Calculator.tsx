import { score } from "../../../modules/helpers/grade-display.util";
import { useState } from "react";
import { CalculatorIcon } from "@solar-icons/react/outline/calculator";
import { forecast } from "../../domain/grades/grade-math.util";
import type { MarkGroup } from "../../domain";
import { push } from "../../../modules/libs/bottom-sheet";
import { GradeTile } from "../../../modules/ui/GradeTile";

const plural = new Intl.PluralRules("ru");

function countText(n: number) {
  const form = plural.select(n);
  return n + " " + (form === "one" ? "пятёрка" : form === "few" ? "пятёрки" : "пятёрок");
}

export function CalculatorButton({ subject }: { subject: MarkGroup }) {
  return (
    <button
      aria-label="Рассчитать оценку"
      className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-sheet-card px-3 text-sm font-medium active:opacity-70"
      onClick={() =>
        push({ label: "Калькулятор оценок", element: <Calculator subject={subject} /> })
      }
    >
      <CalculatorIcon size={18} />
      Калькулятор
    </button>
  );
}

export function Calculator({ subject }: { subject: MarkGroup }) {
  const [goal, setGoal] = useState(4.5);
  const [trials, setTrials] = useState<number[]>([]);
  const { current, projected, needed } = forecast(
    subject.marks.map((m) => m.mark),
    trials,
    goal,
  );
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Калькулятор оценок</h2>
        <p className="mt-1 text-sm text-secondary">{subject.name}</p>
      </div>
      <div className="rounded-2xl bg-sheet-card p-4">
        <p className="text-sm text-secondary">Средний балл</p>
        <p className="mt-1 flex items-center gap-3 text-3xl font-bold tabular-nums">
          {score(current)} <span className="text-secondary">→</span>
          <span className={needed === 0 ? "text-grade-5" : ""}>{score(projected)}</span>
        </p>
        <label className="mt-4 flex justify-between font-medium" htmlFor="grade-goal">
          Цель <b>{score(goal)}</b>
        </label>
        <input
          id="grade-goal"
          type="range"
          min="2"
          max="5"
          step="0.05"
          value={goal}
          onChange={(e) => setGoal(e.currentTarget.valueAsNumber)}
          className="h-9 w-full accent-grade-5"
        />
        <p className="text-sm font-medium" aria-live="polite">
          {needed === 0
            ? "Цель достигнута"
            : needed === null
              ? "Для 5,00 все оценки должны быть пятёрками"
              : "До цели " + countText(needed)}
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Добавить оценку</h3>
        <div className="flex gap-2">
          {[5, 4, 3, 2].map((n) => (
            <button
              key={n}
              className="w-14 active:opacity-60"
              aria-label={"Добавить " + n}
              onClick={() => setTrials((v) => [...v, n])}
            >
              <GradeTile grade={n} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Пробные оценки</h3>
          <button
            disabled={!trials.length}
            className="min-h-11 text-sm disabled:opacity-40"
            onClick={() => setTrials((v) => v.slice(0, -1))}
          >
            Отменить
          </button>
        </div>
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
          {!trials.length && (
            <p className="text-sm text-secondary">Выберите оценку, чтобы увидеть прогноз</p>
          )}
          {trials.map((n, i) => (
            <button
              key={i}
              className="w-10"
              aria-label={"Убрать " + n}
              onClick={() => setTrials((v) => v.filter((_, j) => j !== i))}
            >
              <GradeTile compact grade={n} />
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs leading-5 text-secondary">
        Все числовые оценки имеют одинаковый вес. Пробные оценки остаются только в калькуляторе.
      </p>
      <button
        className="min-h-12 w-full rounded-2xl bg-selected font-semibold text-on-selected"
        onClick={() => {
          setGoal(4.5);
          setTrials([]);
        }}
      >
        Сбросить
      </button>
    </section>
  );
}
