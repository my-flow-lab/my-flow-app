import { LogoSVG } from "../../../assets/LogoSVG";
import { GradeTile } from "../../../modules/ui/GradeTile";
import type { Recap } from "../../domain/recap/recap.util";

const score = (n: number) => n.toFixed(2).replace(".", ",");
const months = ["Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

export function RecapMascot() {
  return (
    <span aria-hidden className="recap-mascot">
      <LogoSVG size={120} />
    </span>
  );
}

export function scenes(d: Recap, name: string) {
  const peak = Math.max(...d.months);
  const end = new Date(d.end + "T12:00:00").toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
  });
  const period = "1 сентября — " + end + " 2026";
  const leaders = months.filter((_, i) => d.months[i] === peak);
  return [
    <article key="cover" className="cover">
      <RecapMascot />
      <h2>
        {name}, вот твои
        <br />
        итоги года
      </h2>
      <p>{period}</p>
    </article>,
    <article key="total" className="total">
      <RecapMascot />
      <h2>За этот семестр</h2>
      <dl className="recap-stats">
        <div>
          <dt>Оценок</dt>
          <dd>{d.total}</dd>
        </div>
        <div>
          <dt>Предметов с оценками</dt>
          <dd>{d.count}</dd>
        </div>
      </dl>
    </article>,
    <article key="month" className="month">
      <RecapMascot />
      <h2>Оценки по месяцам</h2>
      <div className="recap-months">
        {months.map((month, i) => (
          <div key={month}>
            <b>{d.months[i]}</b>
            <span
              className={d.months[i] === peak ? "bg-grade-5" : "bg-chart-frame"}
              style={{ height: (65 * d.months[i]) / peak + "%", animationDelay: i * 90 + "ms" }}
            />
            {month.slice(0, 3)}
          </div>
        ))}
      </div>
      <p>
        {leaders.length === 1
          ? "Больше всего оценок за месяц — " + peak
          : "Максимум за месяц — " + peak}
      </p>
    </article>,
    ...(d.fives
      ? [
          <article key="fives" className="fives">
            <div className="recap-celebrate">
              <RecapMascot />
              {Array.from({ length: Math.min(d.fives, 4) }, (_, i) => (
                <span aria-hidden key={i}>
                  <GradeTile grade={5} />
                </span>
              ))}
            </div>
            <h2>Пятёрок в дневнике</h2>
            <strong>{d.fives}</strong>
            <p>Это {Math.round((d.fives / d.total) * 100)}% всех оценок за семестр</p>
          </article>,
        ]
      : []),
    <article key="best" className="best">
      <RecapMascot />
      <p>Самый высокий средний балл</p>
      <h2>{d.best.name}</h2>
      <div className="recap-subject">
        <strong>{score(d.best.average)}</strong>
        <p>Оценок по предмету — {d.best.count}</p>
      </div>
    </article>,
    <article key="end" className="end">
      <RecapMascot />
      <h2>Итоги года</h2>
      <p>{period}</p>
      <dl className="recap-summary">
        {[
          ["Средний балл", score(d.average)],
          ["Предметов", d.count],
          ["Оценок", d.total],
          ["Пятёрок", d.fives],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </article>,
  ];
}
