import React, { useEffect, useRef, useState } from "react";
import { getAssessmentProgress, getStudentTopicProgress } from "./diagnosticApi.js";

const dayMillis = 86400000;
const shortDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
const percentFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const plotHeight = 250;

function percentage(value) {
  return `${percentFormat.format(value)}%`;
}

function dateLabel(value) {
  return shortDate.format(new Date(value));
}

function usePlotWidth(plotRef) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const measure = () => setWidth(Math.floor(plot.getBoundingClientRect().width) || 640);
    measure();
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(measure);
      observer.observe(plot);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [plotRef]);
  return width;
}

function Plot({ progress, days }) {
  const plot = useRef(null);
  const width = usePlotWidth(plot);
  const { checks, forecast, thresholdPercent, nextReviewDate } = progress;
  const firstDay = Date.parse(checks[0].date);
  const lastDay = Date.parse(checks.at(-1).date);
  const end = Date.parse(forecast.at(-1)?.date ?? checks.at(-1).date);
  const start = Math.min(days ? Math.max(firstDay, lastDay - days * dayMillis) : firstDay, lastDay - dayMillis);
  const visibleChecks = checks.filter(({ date }) => Date.parse(date) >= start);
  const pointsByValue = new Map(visibleChecks.map((point) => [`${point.date}:${point.scorePercent}`, point]));
  const latest = checks.at(-1);
  const labelPoint = `${latest.date}:${latest.scorePercent}`;
  const visibleScores = [...visibleChecks, ...forecast].map(({ scorePercent }) => scorePercent);
  const min = Math.max(0, Math.floor((Math.min(thresholdPercent, ...visibleScores) - 5) / 10) * 10);
  const range = 100 - min;
  const tickStep = range <= 50 ? 10 : 20;
  const yTicks = Array.from({ length: Math.floor(range / tickStep) + 1 }, (_, index) => 100 - index * tickStep);
  const left = 44;
  const right = Math.max(left + 1, width - 18);
  const top = 45;
  const bottom = plotHeight - 33;
  const x = (time) => left + (time - start) / Math.max(dayMillis, end - start) * (right - left);
  const y = (score) => bottom - (score - min) / range * (bottom - top);
  const divider = x(lastDay);
  const review = nextReviewDate ? x(Date.parse(nextReviewDate)) : null;
  const calloutWidth = 133;
  const calloutCenter = review === null ? 0 : Math.max(left + calloutWidth / 2, Math.min(right - calloutWidth / 2, review));
  const ticks = [lastDay, end];
  for (const value of [start, start + Math.round((end - start) / (2 * dayMillis)) * dayMillis]) {
    if (ticks.every((other) => Math.abs(x(value) - x(other)) >= (width < 380 ? 66 : 88))) ticks.push(value);
  }
  const labeled = [[x(lastDay), y(latest.scorePercent)]];
  const path = forecast.map((point, index) => `${index === 0 ? "M" : "L"}${x(Date.parse(point.date))} ${y(point.scorePercent)}`).join(" ");

  return (
    <figure className="chart__figure">
      <div className="chart__plot" ref={plot}>
        {width > 0 && (
          <svg
            width={width}
            height={plotHeight}
            viewBox={`0 0 ${width} ${plotHeight}`}
            role="img"
            aria-label={`Результаты проверок по теме «${progress.topicTitle}». Последний результат ${percentage(latest.scorePercent)}. Порог ${percentage(thresholdPercent)}.`}
          >
            <rect className="chart__future" x={divider} y={top} width={right - divider} height={bottom - top} />
            {yTicks.map((tick) => (
              <g key={tick}>
                <line className="chart__grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
                <text className="chart__tick" x={left - 7} y={y(tick)} dy="0.35em" textAnchor="end">{tick}%</text>
              </g>
            ))}
            <line className="chart__threshold" x1={left} x2={right} y1={y(thresholdPercent)} y2={y(thresholdPercent)} />
            {review !== null && (
              <>
                <line className="chart__review-line" x1={review} x2={review} y1={top} y2={bottom} />
                <rect className="chart__review-bg" x={calloutCenter - calloutWidth / 2} y="4" width={calloutWidth} height="24" rx="6" />
                <text className="chart__review-label" x={calloutCenter} y="16" dy="0.35em" textAnchor="middle">
                  {dateLabel(nextReviewDate)} · повторение
                </text>
              </>
            )}
            <path className="chart__forecast" d={path} fill="none" />
            {[...pointsByValue].map(([key, { date, scorePercent }]) => {
              const px = x(Date.parse(date));
              const py = y(scorePercent);
              const canLabel = key === labelPoint || (
                width >= 440 && labeled.every(([lx, ly]) => Math.abs(px - lx) > 46 || Math.abs(py - ly) > 17)
              );
              if (canLabel && key !== labelPoint) labeled.push([px, py]);
              return (
                <g key={key}>
                  <circle className="chart__point" cx={px} cy={py} r={key === labelPoint ? 5.5 : 4.5}>
                    <title>{dateLabel(date)} · {percentage(scorePercent)}</title>
                  </circle>
                  {canLabel && (
                    <text className="chart__point-label" x={px} y={py - 10} textAnchor="middle">
                      {percentage(scorePercent)}
                    </text>
                  )}
                </g>
              );
            })}
            {ticks.sort((a, b) => a - b).map((tick) => (
              <text className="chart__tick" key={tick} x={x(tick)} y={bottom + 22} textAnchor={tick === start ? "start" : tick === end ? "end" : "middle"}>
                {dateLabel(tick)}
              </text>
            ))}
          </svg>
        )}
      </div>
      <figcaption className="chart__caption">
        <ul className="chart__legend">
          <li><span className="chart__key chart__key--point" aria-hidden="true" />Результаты проверок</li>
          <li><span className="chart__key chart__key--forecast" aria-hidden="true" />Прогноз освоения</li>
          <li><span className="chart__key chart__key--threshold" aria-hidden="true" />Порог · {percentage(thresholdPercent)}</li>
        </ul>
        <p>Точки — результаты проверок. Пунктир — демонстрационный прогноз после последней проверки.</p>
      </figcaption>
    </figure>
  );
}

export function ProgressChart({ topicId, assessmentId, thresholdVersion }) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [days, setDays] = useState(0);

  useEffect(() => {
    let active = true;
    const request = assessmentId ? getAssessmentProgress(assessmentId) : getStudentTopicProgress(topicId);
    request.then(
      (data) => { if (active) setProgress(data); },
      (failure) => { if (active) setError(failure.message || "Не удалось загрузить график."); },
    );
    return () => { active = false; };
  }, [topicId, assessmentId, thresholdVersion]);

  return (
    <section className="card chart" aria-label="Результаты проверок и прогноз">
      <div className="chart__head">
        <div>
          <h2 className="chart__title">Результаты проверок и прогноз</h2>
          {progress && <p className="chart__subtitle">{progress.topicTitle} · результаты сессий и расчетная оценка освоения, %</p>}
        </div>
        {progress && progress.checks.length > 1 && (
          <select className="select chart__period" aria-label="Период результатов" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value="0">Вся история</option>
            <option value="30">Последние 30 дней</option>
            <option value="90">Последние 90 дней</option>
          </select>
        )}
      </div>
      {error && <p className="diagnostic-error" role="alert">{error}</p>}
      {!progress && !error && <p className="chart__state" role="status">Загружаем прогноз…</p>}
      {progress && (progress.checks.length > 0
        ? <Plot progress={progress} days={days} />
        : <p className="chart__state">График появится после первичной диагностики по теме.</p>)}
    </section>
  );
}
