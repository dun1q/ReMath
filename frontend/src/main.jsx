import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import logo from "../../markup/images/logo.svg";
import doneIcon from "../../markup/images/done.svg";
import lossIcon from "../../markup/images/loss.svg";
import "../../markup/styles/common.css";
import "../../markup/styles/guest.css";
import "../../markup/styles/index.css";
import "../../markup/styles/check.css";
import "../../markup/styles/result.css";
import "../../markup/styles/profile.css";
import "../../markup/styles/chart.css";
import "../../markup/styles/topics.css";
import "./diagnostic.css";
import { GuestPage } from "./GuestPage.jsx";
import { LoginPage } from "./LoginPage.jsx";
import { ProfilePage } from "./ProfilePage.jsx";
import { ProgressChart } from "./ProgressChart.jsx";
import { RegistrationPage } from "./RegistrationPage.jsx";
import { StudentHome } from "./StudentHome.jsx";
import { TopicsPage } from "./TopicsPage.jsx";
import { initials } from "./studentDisplay.js";
import {
  abandonAssessment,
  getAssessment,
  getRegistration,
  startGuestDiagnostic,
  startTopicAssessment,
  submitAnswer,
} from "./diagnosticApi.js";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" });
const reviewDateFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeZone: "UTC",
});
const percentFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

function currentAssessmentId() {
  return new URLSearchParams(location.search).get("assessment");
}

function currentScreen() {
  const query = new URLSearchParams(location.search);
  if (query.has("profile")) return "profile";
  if (query.has("topics")) return "topics";
  if (query.has("login")) return "login";
  if (query.has("register")) return "register";
  return "diagnostic";
}

function TaskAnswer({ task, pending, onSubmit }) {
  const [answer, setAnswer] = useState("");
  const isChoice = task.answerType === "single_choice";

  function handleSubmit(event) {
    event.preventDefault();
    if (answer.trim() && !pending) {
      onSubmit(isChoice ? { selectedOptionId: answer } : { value: answer });
    }
  }

  return (
    <form className="task__form" onSubmit={handleSubmit}>
      {isChoice ? (
        <fieldset className="task__field task-options" disabled={pending}>
          <legend className="task__label">Выберите один вариант</legend>
          {task.options.map((option) => (
            <label className="task-option" key={option.id}>
              <input
                type="radio"
                name="answer"
                value={option.id}
                checked={answer === option.id}
                onChange={(event) => setAnswer(event.target.value)}
                required
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      ) : (
        <>
          <label className="task__label" htmlFor="answer">Ваш ответ</label>
          <div className="task__field">
            <input
              className="task__input"
              id="answer"
              type="text"
              inputMode="decimal"
              placeholder="Введите число"
              aria-describedby="answer-hint"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={pending}
              required
            />
            {task.unit && <span className="task__hint">{task.unit}</span>}
          </div>
        </>
      )}
      <div className="task__actions">
        <button className="button" type="submit" disabled={pending || !answer.trim()}>
          Отправить ответ
        </button>
        {!isChoice && (
          <span className="task__hint" id="answer-hint">
            {task.inputHint || "Можно использовать точку или запятую."}
          </span>
        )}
      </div>
    </form>
  );
}

function AssessmentPage({ assessment, pending, error, onSubmit, onAbandon }) {
  const { task, position, totalTasks, estimatedMinutes, topicTitle, assessmentType } = assessment;
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus();
  }, [task.id]);

  return (
    <main className="page assessment-page">
      <div className="container">
        <div className="page-head">
          <div className="page-head__text">
            <h1 className="page-head__title">{assessmentType === "review" ? "Повторная проверка" : "Первичная диагностика"}</h1>
            <p className="page-head__subtitle">{topicTitle} · {totalTasks} заданий · около {estimatedMinutes} минут</p>
          </div>
        </div>
        <div className="page-body">
          <div className="page-body__main">
            <section className="card task" aria-labelledby="task-title">
              <div className="task__progress">
                <div className="task__progress-top">
                  <span className="task__step">Задание {position} из {totalTasks}</span>
                  <span className="task__done">Выполнено {position - 1} из {totalTasks} заданий</span>
                </div>
                <div className="progress" aria-hidden="true">
                  {Array.from({ length: totalTasks }, (_, index) => {
                    const step = index + 1;
                    let className = "progress__item";
                    if (step < position) className += " progress__item--done";
                    if (step === position) className += " progress__item--current";
                    return <span className={className} key={step} />;
                  })}
                </div>
              </div>
              <div className="task__body">
                <p className="task__category">{topicTitle} · {task.concept}</p>
                <h2 className="task__title" id="task-title" ref={heading} tabIndex={-1}>
                  {task.title || task.prompt}
                </h2>
                {task.title && <p className="task__text">{task.prompt}</p>}
                {task.formula && <div className="task__formula">{task.formula}</div>}
                {task.imageUrl && <img className="task-image" src={task.imageUrl} alt={task.imageAlt || ""} />}
                <TaskAnswer key={task.id} task={task} pending={pending} onSubmit={onSubmit} />
                {error && <p className="diagnostic-error" role="alert">{error}</p>}
              </div>
            </section>
            <p className="task-note">
              Ответ сохраняется после нажатия «Отправить ответ».<br />
              Время выполнения не ограничено.
            </p>
          </div>
          <aside className="card assessment-aside" aria-label="Управление проверкой">
            <button className="button button--secondary" type="button" disabled={pending} onClick={onAbandon}>
              Прервать проверку
            </button>
          </aside>
        </div>
      </div>
    </main>
  );
}

function ResultPage({ assessment }) {
  const account = getRegistration();
  const isSaved = account?.savedResult?.assessmentId === assessment.assessmentId;
  const completionDate = dateFormat.format(new Date(assessment.completedAt));
  const reviewDate = reviewDateFormat.format(new Date(assessment.recommendedReviewDate));
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus();
  }, []);

  return (
    <main className="page assessment-page">
      <div className="container">
        <div className="page-head">
          <div className="page-head__text">
            <h1 className="page-head__title" ref={heading} tabIndex={-1}>
              {assessment.assessmentType === "review" ? "Повторная проверка завершена" : "Диагностика завершена"}
            </h1>
          </div>
        </div>
        <div className="page-body">
          <div className="page-body__main">
            <section className="card result" aria-labelledby="result-title">
              <div className="result__top">
                <span className="badge">Проверка завершена</span>
                <time className="result__date" dateTime={assessment.completedAt}>{completionDate}</time>
              </div>
              <h2 className="result__title" id="result-title">{assessment.topicTitle}</h2>
              <div className="result__score">
                <p className="result__percent">{percentFormat.format(assessment.scorePercent)}%</p>
                <div className="result__summary">
                  <p className="result__summary-title">Верно выполнено {assessment.correctCount} из {assessment.totalTasks} заданий</p>
                  <p className="result__summary-text">Порог освоения: {assessment.thresholdPercent}%</p>
                </div>
              </div>
              <ul className="result__tasks">
                {assessment.conceptResults.map(({ taskId, concept, correct }) => (
                  <li className={correct ? "result-task result-task--correct" : "result-task result-task--wrong"} key={taskId}>
                    <img src={correct ? doneIcon : lossIcon} alt={correct ? "Верно" : "Неверно"} width="15" height="15" />
                    {concept}
                  </li>
                ))}
              </ul>
              <div className="result__next">
                <div className="result__next-date">
                  <p className="result__next-label">Рекомендуемая следующая проверка</p>
                  <time className="result__next-value" dateTime={assessment.recommendedReviewDate}>{reviewDate}</time>
                </div>
                <p className="result__next-text">В этой версии используется пример даты повторения.</p>
              </div>
            </section>
            <ProgressChart assessmentId={assessment.assessmentId} />
          </div>
          <aside className="card review assessment-aside" aria-label="Действия после проверки">
            <div className="review__actions">
              {(!account || isSaved) && (
                <a
                  className="button"
                  href={isSaved ? "?profile=1" : `?register=1&assessment=${encodeURIComponent(assessment.assessmentId)}`}
                >
                  {isSaved ? "Открыть сохранённый результат в аккаунте" : "Зарегистрироваться и сохранить результат"}
                </a>
              )}
              {account && <a className="button button--secondary" href="?topics=1">К темам</a>}
              <a className="button button--secondary" href="./">На главную</a>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function DiagnosticFlow({ isStudent }) {
  const [assessmentId, setAssessmentId] = useState(currentAssessmentId);
  const [assessment, setAssessment] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function syncLocation() {
      const nextId = currentAssessmentId();
      if (nextId === assessmentId) return;
      setAssessment(null);
      setError("");
      setAssessmentId(nextId);
    }
    window.addEventListener("popstate", syncLocation);
    return () => window.removeEventListener("popstate", syncLocation);
  }, [assessmentId]);

  useEffect(() => {
    if (!assessmentId) return;
    let ignore = false;
    getAssessment(assessmentId).then(
      (value) => { if (!ignore) setAssessment(value); },
      (failure) => { if (!ignore) setError(failure.message); },
    );
    return () => { ignore = true; };
  }, [assessmentId]);

  async function runAction(action) {
    setPending(true);
    setError("");
    try {
      const current = await action();
      setAssessment(current);
      if (current.assessmentId !== assessmentId) {
        const url = new URL(location.href);
        url.searchParams.set("assessment", current.assessmentId);
        history.pushState(null, "", url);
        setAssessmentId(current.assessmentId);
      }
    } catch (failure) {
      setError(failure.message || "Не удалось выполнить действие. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  let page;
  if (!assessmentId) {
    page = isStudent ? (
      <StudentHome pending={pending} error={error} onStart={(topicId) => runAction(() => startTopicAssessment(topicId))} />
    ) : (
      <GuestPage pending={pending} error={error} onStart={() => runAction(startGuestDiagnostic)} />
    );
  } else if (assessment?.status === "in_progress") {
    page = (
      <AssessmentPage
        assessment={assessment}
        pending={pending}
        error={error}
        onSubmit={(answer) => runAction(() => submitAnswer(assessmentId, assessment.task.id, answer))}
        onAbandon={() => {
          if (window.confirm("Прервать проверку?")) {
            runAction(() => abandonAssessment(assessmentId));
          }
        }}
      />
    );
  } else if (assessment?.status === "completed") {
    page = <ResultPage assessment={assessment} />;
  } else {
    const message = error || (assessment?.status === "abandoned" ? "Проверка прервана." : "");
    page = (
      <main className="page container diagnostic">
        <p role="status">{message || "Загружаем проверку…"}</p>
        {message && (getRegistration()
          ? <a className="button result-home" href="?topics=1">К темам</a>
          : <a className="button result-home" href="./">На главную</a>)}
      </main>
    );
  }

  return page;
}

function App() {
  const [screen, setScreen] = useState(currentScreen);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    function syncScreen() {
      setNotice("");
      setScreen(currentScreen());
    }
    window.addEventListener("popstate", syncScreen);
    return () => window.removeEventListener("popstate", syncScreen);
  }, []);

  function showProfileAfterRegistration(guestResultStatus) {
    if (guestResultStatus === "imported") {
      setNotice("Результат диагностики сохранён в истории.");
    } else if (guestResultStatus === "unavailable") {
      setNotice("Аккаунт создан. Гостевой результат перенести не удалось.");
    }
    openProfile();
  }

  function openProfile() {
    history.replaceState(null, "", "?profile=1");
    setScreen("profile");
  }

  function openAssessment(assessmentId) {
    const query = new URLSearchParams({ assessment: assessmentId, from: "topics" });
    history.pushState(null, "", `?${query}`);
    setScreen("diagnostic");
  }

  function showGuestHome() {
    setNotice("");
    history.replaceState(null, "", "./");
    setScreen("diagnostic");
  }

  const student = getRegistration()?.registration.student;
  const fromTopics = new URLSearchParams(location.search).get("from") === "topics";
  const topicsActive = screen === "topics" || (screen === "diagnostic" && fromTopics);
  const homeActive = screen === "diagnostic" && !fromTopics;
  return (
    <>
      <header className="header">
        <div className={student ? "header__inner container" : "header__inner container guest-header"}>
          <a className="header__logo" href="./">
            <img src={logo} alt="ReMath — главная" width="160" height="40" />
          </a>
          {student && (
            <nav className="header__nav nav" aria-label="Основная навигация">
              <ul className="nav__list">
                <li>
                  <a
                    className={homeActive ? "nav__link nav__link--active" : "nav__link"}
                    aria-current={homeActive ? "location" : undefined}
                    href="./"
                  >
                    Главная
                  </a>
                </li>
                <li>
                  <a
                    className={topicsActive ? "nav__link nav__link--active" : "nav__link"}
                    aria-current={topicsActive ? (screen === "topics" ? "page" : "location") : undefined}
                    href="?topics=1"
                  >
                    Темы
                  </a>
                </li>
                <li>
                  <a
                    className={screen === "profile" ? "nav__link nav__link--active" : "nav__link"}
                    aria-current={screen === "profile" ? "page" : undefined}
                    href="?profile=1"
                  >
                    Личный кабинет
                  </a>
                </li>
              </ul>
            </nav>
          )}
          {student ? (
            <a className="header__user user" href="?profile=1" aria-label={`Личный кабинет, ${student.displayName}`}>
              <span className="user__name">{student.displayName}</span>
              <span className="user__avatar" aria-hidden="true">{initials(student.displayName)}</span>
            </a>
          ) : (
            <div className="guest-header__actions">
              <a className="button button--secondary" href="?login=1" aria-current={screen === "login" ? "page" : undefined}>
                Войти
              </a>
              <a className="button" href="?register=1" aria-current={screen === "register" ? "page" : undefined}>
                Зарегистрироваться
              </a>
            </div>
          )}
        </div>
      </header>
      {screen === "profile" && <ProfilePage notice={notice} onSignedOut={showGuestHome} />}
      {screen === "topics" && <TopicsPage onAssessmentStarted={openAssessment} />}
      {screen === "login" && <LoginPage onLoggedIn={openProfile} />}
      {screen === "register" && (
        <RegistrationPage assessmentId={currentAssessmentId()} onRegistered={showProfileAfterRegistration} />
      )}
      {screen === "diagnostic" && <DiagnosticFlow isStudent={Boolean(student)} />}
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
