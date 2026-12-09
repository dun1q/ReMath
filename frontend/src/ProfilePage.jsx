import React, { useEffect, useRef, useState } from "react";
import { getAssessmentHistory, getStudentProfile, getTopics, logoutStudent, setStudentThreshold } from "./diagnosticApi.js";
import { ProgressChart } from "./ProgressChart.jsx";
import { initials } from "./studentDisplay.js";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" });
const reviewDateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "UTC" });
const percentFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const assessmentTypeLabels = {
  diagnostic: "Первичная диагностика",
  review: "Повторная проверка",
};

function CheckStats({ latest, previous, nextReviewDate }) {
  return (
    <div className="stats">
      <section className="card stat">
        <h2 className="stat__label">Последняя проверка</h2>
        <p className="stat__value">{percentFormat.format(latest.scorePercent)}%</p>
        <time className="stat__note" dateTime={latest.completedAt}>
          {dateFormat.format(new Date(latest.completedAt))}
        </time>
      </section>
      {previous && (
        <section className="card stat">
          <h2 className="stat__label">Предыдущая проверка</h2>
          <p className="stat__value">{percentFormat.format(previous.scorePercent)}%</p>
          <time className="stat__note" dateTime={previous.completedAt}>{dateFormat.format(new Date(previous.completedAt))}</time>
        </section>
      )}
      <section className="card stat">
        <h2 className="stat__label">Рекомендуемая проверка</h2>
        <time className="stat__value stat__value--accent" dateTime={nextReviewDate}>
          {reviewDateFormat.format(new Date(nextReviewDate))}
        </time>
      </section>
    </div>
  );
}

function ThresholdCard({ student, onSaved }) {
  const [value, setValue] = useState(String(student.thresholdPercent));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const canEdit = student.thresholdStatus === "available";
  const locked = student.thresholdStatus === "locked";

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canEdit || pending) return;
    setPending(true);
    setError("");
    try {
      const updated = await setStudentThreshold({ thresholdPercent: Number(value) });
      setValue(String(updated.thresholdPercent));
      onSaved(updated);
    } catch (failure) {
      setError(failure.message || "Не удалось сохранить порог.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card threshold">
      <h2 className="threshold__title">Выбранный порог</h2>
      <form onSubmit={handleSubmit}>
        <div className="threshold__field">
          <input
            className="threshold__input"
            type="text"
            inputMode="numeric"
            value={value}
            aria-label="Порог в процентах"
            aria-describedby="threshold-description threshold-rule"
            onChange={(event) => setValue(event.target.value)}
            readOnly={!canEdit || pending}
            required
          />
          <span className="threshold__unit" aria-hidden="true">%</span>
        </div>
        <p className="threshold__hint" id="threshold-description">
          Порог — уровень знаний по теме, при падении до которого ReMath рекомендует повторить материал. Выберите значение от 50% до 95%, по умолчанию 70%.
        </p>
        <p className="threshold__hint" id="threshold-rule">
          Порог можно задать один раз, после первичной диагностики, изменить его потом нельзя.
        </p>
        {error && <p className="diagnostic-error" role="alert">{error}</p>}
        {locked ? (
          <p className="threshold__status" role="status">Порог сохранен</p>
        ) : (
          <button className="button button--secondary" type="submit" disabled={!canEdit || pending}>
            Сохранить порог
          </button>
        )}
      </form>
    </section>
  );
}

function History({ items }) {
  return (
    <section className="card history" aria-labelledby="history-title">
      <h2 className="history__title" id="history-title">История проверок</h2>
      {items.length > 0 ? (
        <div className="history-scroll" role="region" aria-labelledby="history-title" tabIndex={0}>
          <table className="history__table">
            <thead>
              <tr>
                <th scope="col">Дата</th>
                <th scope="col">Результат</th>
                <th scope="col">Тема и вид проверки</th>
                <th scope="col">Следующее повторение</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.assessmentId}>
                  <td><time dateTime={item.completedAt}>{dateFormat.format(new Date(item.completedAt))}</time></td>
                  <td className="history__result">{percentFormat.format(item.scorePercent)}%</td>
                  <td>
                    <a className="history-link" href={`?assessment=${encodeURIComponent(item.assessmentId)}`}>
                      {item.topicTitle}
                    </a>
                    <span className="history__session">{assessmentTypeLabels[item.assessmentType]}</span>
                  </td>
                  <td>
                    <time dateTime={item.recommendedReviewDate}>
                      {reviewDateFormat.format(new Date(item.recommendedReviewDate))}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="history-empty">Здесь появятся результаты завершённых проверок.</p>
      )}
    </section>
  );
}

export function ProfilePage({ notice, onSignedOut }) {
  const [profile, setProfile] = useState(null);
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [error, setError] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const heading = useRef(null);

  useEffect(() => {
    heading.current.focus();
    let ignore = false;
    Promise.all([getStudentProfile(), getAssessmentHistory(), getTopics()]).then(
      ([student, { items }, { block }]) => {
        if (ignore) return;
        setProfile({ student, items, block });
        setSelectedTopicId(items[0]?.topicId ?? block.items[0].topicId);
      },
      (failure) => { if (!ignore) setError(failure); },
    );
    return () => { ignore = true; };
  }, []);

  function handleThresholdSaved(student) {
    setProfile((current) => ({ ...current, student }));
    getTopics().then(
      ({ block }) => setProfile((current) => ({ ...current, block })),
      setError,
    );
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      await logoutStudent();
      onSignedOut();
    } catch (failure) {
      setSignOutError(failure.message || "Не удалось выйти. Попробуйте ещё раз.");
    } finally {
      setSigningOut(false);
    }
  }

  const selectedTopic = profile?.block.items.find(({ topicId }) => topicId === selectedTopicId);
  const [latest, previous] = profile?.items.filter(({ topicId }) => topicId === selectedTopicId) ?? [];

  return (
    <main className="page container profile-page">
      <div className="page-head profile-header">
        <div className="page-head__text">
          <h1 className="page-head__title" ref={heading} tabIndex={-1}>Личный кабинет</h1>
          <p className="page-head__subtitle">Результаты проверок, прогноз и рекомендации по повторению</p>
        </div>
        {profile && (
          <button className="button button--secondary" type="button" disabled={signingOut} onClick={handleSignOut}>
            Выйти
          </button>
        )}
      </div>
      {notice && <p className="profile-notice" role="status">{notice}</p>}
      {signOutError && <p className="profile-notice diagnostic-error" role="alert">{signOutError}</p>}
      {profile && (
        <div className="cabinet">
          <aside className="cabinet__side">
            <section className="card profile" aria-label="Профиль">
              <span className="profile__avatar" aria-hidden="true">{initials(profile.student.displayName)}</span>
              <h2 className="profile__name">{profile.student.displayName}</h2>
              <div className="profile__disciplines">
                <p className="profile__label">Ваши дисциплины</p>
                <p className="profile__discipline">Статическое и динамическое моделирование</p>
                <span className="badge">{profile.block.items.length} темы в блоке «{profile.block.title}»</span>
              </div>
            </section>
            <ThresholdCard student={profile.student} onSaved={handleThresholdSaved} />
            <div className="side-note">
              <p className="side-note__title">Прогноз - не результат проверки</p>
              <p className="side-note__text">Модель оценивает возможное изменение освоения темы. Чтобы получить новый фактический результат, пройдите проверку.</p>
            </div>
          </aside>
          <div className="cabinet__main">
            <div className="toolbar">
              <select className="select" aria-label="Тема" value={selectedTopicId} onChange={(event) => setSelectedTopicId(event.target.value)}>
                {profile.block.items.map(({ topicId, title }) => <option key={topicId} value={topicId}>{title}</option>)}
              </select>
              {latest && (
                <p className="toolbar__updated">Обновлено <time dateTime={latest.completedAt}>{dateFormat.format(new Date(latest.completedAt))}</time></p>
              )}
            </div>
            {latest && selectedTopic && (
              <CheckStats latest={latest} previous={previous} nextReviewDate={selectedTopic.nextReviewDate} />
            )}
            {selectedTopic && <ProgressChart key={selectedTopicId} topicId={selectedTopicId} thresholdVersion={profile.student.thresholdPercent} />}
            <History items={profile.items} />
          </div>
        </div>
      )}
      {!profile && !error && <p role="status">Загружаем личный кабинет…</p>}
      {error && (
        <div>
          <p role="alert">{error.message}</p>
          {error.code === "authentication_required" && (
            <a className="button result-home" href="?login=1">Войти</a>
          )}
        </div>
      )}
    </main>
  );
}
