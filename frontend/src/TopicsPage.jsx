import React, { useEffect, useState } from "react";
import catalogChevron from "../../markup/images/spisok.svg";
import topicArrow from "../../markup/images/chevron-right.svg";
import setIcon from "../../markup/images/tema2.svg";
import definitionIcon from "../../markup/images/tema3.svg";
import cardinalityIcon from "../../markup/images/tema1.svg";
import { getTopics, startTopicAssessment } from "./diagnosticApi.js";

const icons = [setIcon, setIcon, definitionIcon, cardinalityIcon];
const checkDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const reviewDate = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const localDate = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const percent = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

function TopicRow({ topic, pending, onStart }) {
  const { lastAssessment, nextReviewDate } = topic;
  const dueDate = nextReviewDate ? reviewDate.format(new Date(nextReviewDate)) : "";
  const dueToday = dueDate === localDate.format(new Date());
  const nextDateLabel = topic.canStartAssessment ? "Следующая проверка" : "Повторение доступно с";

  return (
    <li id={topic.topicId} className={lastAssessment ? "topic-row topic--started" : "topic-row"}>
      <button
        className="topic topic-row__main"
        type="button"
        onClick={onStart}
        disabled={pending || !topic.canStartAssessment}
        aria-label={`Начать проверку: ${topic.title}`}
      >
        <span className="topic__icon">
          <img src={icons[topic.position - 1]} alt="" width="34" height="34" />
        </span>
        <span className="topic__info">
          <span className="topic__name">{topic.title}</span>
          {lastAssessment && (
            <span className="topic__meta">
              Последняя проверка · <time dateTime={lastAssessment.completedAt}>{checkDate.format(new Date(lastAssessment.completedAt))}</time>
              {" · "}{percent.format(lastAssessment.scorePercent)}%
            </span>
          )}
          <span className="topic__meta">{topic.taskCount} заданий · около {topic.estimatedMinutes} минут</span>
        </span>
        {lastAssessment ? (
          <span className="topic__next">
            <span className="topic__label">{nextDateLabel}</span>
            <time className={dueToday ? "topic__date topic__date--today" : "topic__date"} dateTime={nextReviewDate}>
              {dueToday ? "Сегодня" : dueDate}
            </time>
          </span>
        ) : (
          <span className="badge catalog__new">Новая</span>
        )}
        {topic.canStartAssessment && <img className="topic__arrow" src={topicArrow} alt="" width="16" height="16" />}
      </button>
    </li>
  );
}

export function TopicsPage({ onAssessmentStarted }) {
  const [block, setBlock] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    getTopics().then(
      (catalog) => { if (active) setBlock(catalog.block); },
      (error) => { if (active) setLoadError(error); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const fragment = location.hash.slice(1);
    if (!fragment) return;
    const topic = block?.items.find(({ topicId }) => encodeURIComponent(topicId) === fragment);
    if (topic) document.getElementById(topic.topicId)?.scrollIntoView?.({ block: "nearest" });
  }, [block]);

  async function startAssessment(topicId) {
    setPending(true);
    setActionError("");
    try {
      const current = await startTopicAssessment(topicId);
      onAssessmentStarted(current.assessmentId);
    } catch (error) {
      if (error.code === "review_too_early") {
        setActionError(`Повторение доступно с ${reviewDate.format(new Date(error.availableFrom))}.`);
      } else {
        setActionError(error.message || "Не удалось выполнить действие. Попробуйте ещё раз.");
      }
    } finally {
      setPending(false);
    }
  }

  const started = block?.items.filter(({ lastAssessment }) => lastAssessment).length;
  return (
    <main className="page topics-page">
      <div className="container">
        <div className="page-head">
          <div className="page-head__text">
            <h1 className="page-head__title">Темы</h1>
            <p className="page-head__subtitle">Статическое и динамическое моделирование</p>
          </div>
        </div>
        {loadError && (
          <>
            <p role="alert">{loadError.message}</p>
            {loadError.code === "authentication_required" && (
              <a className="button result-home" href="?login=1">Войти</a>
            )}
          </>
        )}
        {!block && !loadError && <p role="status">Загружаем темы…</p>}
        {block && (
          <div className="catalog">
            <details className="card topics catalog__group" open>
              <summary className="catalog__summary">
                <span className="catalog__title">{block.title}</span>
                <span className="catalog__count">
                  {block.items.length} темы <span className="catalog__started">Начато {started} из {block.items.length}</span>
                </span>
                <img className="catalog__chevron" src={catalogChevron} alt="" width="10" height="6" />
              </summary>
              <ul className="topics__list catalog__list">
                {block.items.map((topic) => (
                  <TopicRow
                    key={topic.topicId}
                    topic={topic}
                    pending={pending}
                    onStart={() => startAssessment(topic.topicId)}
                  />
                ))}
              </ul>
            </details>
          </div>
        )}
        {actionError && <p className="diagnostic-error" role="alert">{actionError}</p>}
      </div>
    </main>
  );
}
