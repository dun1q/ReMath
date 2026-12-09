import React, { useEffect, useState } from "react";
import catalogArrow from "../../markup/images/chevron-right.svg";
import nextIcon from "../../markup/images/next.svg";
import setIcon from "../../markup/images/tema2.svg";
import definitionIcon from "../../markup/images/tema3.svg";
import cardinalityIcon from "../../markup/images/tema1.svg";
import { getStudentDashboard } from "./diagnosticApi.js";

const icons = [setIcon, setIcon, definitionIcon, cardinalityIcon];
const calendarFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "UTC" });
const checkDateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const percentFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

function formatCalendarDate(value) {
  return calendarFormat.format(new Date(value));
}

function Recommendation({ topic, threshold, nextReviewDate, pending, onStart }) {
  if (!topic) {
    return (
      <section className="card recommendation">
        <h2 className="recommendation__title">
          {nextReviewDate ? "На сегодня повторений нет" : "Начните с диагностики"}
        </h2>
        <div className="recommendation__body">
          {nextReviewDate ? (
            <p className="recommendation__lead">
              Ближайшая проверка · <time dateTime={nextReviewDate}>{formatCalendarDate(nextReviewDate)}</time>
            </p>
          ) : (
            <a className="button" href="?topics=1">
              Выбрать тему <img src={nextIcon} alt="" width="16" height="16" />
            </a>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="card recommendation" aria-labelledby="recommendation-topic">
      <div className="recommendation__top">
        <span className="badge">Рекомендуем проверить сегодня</span>
        <span className="recommendation__meta">{topic.taskCount} заданий · около {topic.estimatedMinutes} минут</span>
      </div>
      <h2 className="recommendation__title" id="recommendation-topic">{topic.title}</h2>
      <div className="recommendation__stats">
        <span className="recommendation__stat">Последняя проверка · {percentFormat.format(topic.lastAssessment.scorePercent)}%</span>
        <span className="recommendation__stat recommendation__stat--muted">Выбранный порог · {percentFormat.format(threshold)}%</span>
      </div>
      <div className="recommendation__body">
        <div className="recommendation__actions">
          <button className="button" type="button" disabled={pending || !topic.canStartAssessment} onClick={() => onStart(topic.topicId)}>
            Начать проверку <img src={nextIcon} alt="" width="16" height="16" />
          </button>
        </div>
      </div>
    </section>
  );
}

function StudentTopics({ dashboard }) {
  const { topics, today, thresholdPercent } = dashboard;
  const dueIds = new Set(dashboard.dueTopicIds);
  const sorted = [...topics].sort((a, b) => (
    a.nextReviewDate.localeCompare(b.nextReviewDate) || a.position - b.position
  ));
  return (
    <section className="card topics" aria-labelledby="student-topics">
      <div className="topics__head">
        <h2 className="topics__title" id="student-topics">Ваши темы</h2>
        <span className="topics__meta">Выбранный порог · {percentFormat.format(thresholdPercent)}%</span>
      </div>
      <ul className="topics__list">
        {sorted.map((topic) => {
          const current = topic.nextReviewDate === today;
          return (
            <li key={topic.topicId}>
              <a className="topic" href={`?topics=1#${encodeURIComponent(topic.topicId)}`}>
                <span className="topic__icon">
                  <img src={icons[topic.position - 1]} alt="" width="30" height="30" />
                </span>
                <span className="topic__info">
                  <span className="topic__name">{topic.title}</span>
                  <span className="topic__meta">
                    Последняя проверка · <time dateTime={topic.lastAssessment.completedAt}>
                      {checkDateFormat.format(new Date(topic.lastAssessment.completedAt))}
                    </time>
                    {" · "}{percentFormat.format(topic.lastAssessment.scorePercent)}%
                  </span>
                </span>
                <span className="topic__next">
                  <span className="topic__label">{dueIds.has(topic.topicId) ? "Пора повторить" : "Следующая проверка"}</span>
                  <time className={dueIds.has(topic.topicId) ? "topic__date topic__date--today" : "topic__date"} dateTime={topic.nextReviewDate}>
                    {current ? "Сегодня" : formatCalendarDate(topic.nextReviewDate)}
                  </time>
                </span>
                <img className="topic__arrow" src={catalogArrow} alt="" width="16" height="16" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StudentHome({ pending, error, onStart }) {
  const [dashboard, setDashboard] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    getStudentDashboard().then(
      (data) => { if (active) setDashboard(data); },
      (failure) => { if (active) setLoadError(failure); },
    );
    return () => { active = false; };
  }, []);

  const dueTopics = dashboard?.dueTopicIds
    .map((topicId) => dashboard.topics.find((topic) => topic.topicId === topicId))
    .filter(Boolean) ?? [];
  return (
    <main className="page student-home">
      <div className="container">
        <div className="page-head">
          <div className="page-head__text">
            <h1 className="page-head__title">Что стоит повторить сегодня?</h1>
            <p className="page-head__subtitle">Статическое и динамическое моделирование</p>
          </div>
          {dashboard && (
            <time className="page-head__date" dateTime={dashboard.today}>{formatCalendarDate(dashboard.today)}</time>
          )}
        </div>
        {dashboard && (
          <div className="page-body">
            <div className="page-body__main">
              <Recommendation
                topic={dueTopics[0]}
                threshold={dashboard.thresholdPercent}
                nextReviewDate={dashboard.nextReviewDate}
                pending={pending}
                onStart={onStart}
              />
              {error && <p className="diagnostic-error" role="alert">{error}</p>}
              {dashboard.topics.length > 0 && <StudentTopics dashboard={dashboard} />}
            </div>
          </div>
        )}
        {!dashboard && !loadError && <p role="status">Загружаем главную…</p>}
        {loadError && <p role="alert">{loadError.message}</p>}
      </div>
    </main>
  );
}
