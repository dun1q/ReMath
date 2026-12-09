import React, { useState } from "react";
import { demoPassword, getRegistration, registerStudent } from "./diagnosticApi.js";

export function RegistrationPage({ assessmentId, onRegistered }) {
  const [accountExists] = useState(() => Boolean(getRegistration()));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPending(true);
    setError("");

    try {
      const { guestResult } = await registerStudent({
        displayName: fields.get("displayName"),
        email: fields.get("email"),
        password: fields.get("password"),
        guestAssessmentId: assessmentId,
      });
      form.reset();
      onRegistered(guestResult.status);
    } catch (failure) {
      setError(failure.message || "Не удалось создать аккаунт. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  if (accountExists) {
    return (
      <main className="page container diagnostic">
        <h1 className="page-head__title">Аккаунт уже создан</h1>
        <a className="button result-home" href="?profile=1">Открыть личный кабинет</a>
      </main>
    );
  }

  return (
    <main className="page container diagnostic">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">Регистрация</h1>
          {assessmentId && (
            <p className="page-head__subtitle">Создайте аккаунт, чтобы сохранить результат диагностики.</p>
          )}
        </div>
      </div>
      <form className="card registration-card" onSubmit={handleSubmit}>
        <p className="task__hint" id="registration-demo">
          Используйте тестовую почту. Для входа после регистрации понадобится пароль <code>{demoPassword}</code>.
        </p>
        <div>
          <label className="task__label" htmlFor="display-name">Имя</label>
          <input className="task__input" id="display-name" name="displayName" autoComplete="name" disabled={pending} required />
        </div>
        <div>
          <label className="task__label" htmlFor="email">Электронная почта</label>
          <input className="task__input" id="email" name="email" type="email" autoComplete="email" disabled={pending} required />
        </div>
        <div>
          <label className="task__label" htmlFor="password">Пароль</label>
          <input
            className="task__input"
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="registration-demo"
            disabled={pending}
            required
          />
        </div>
        {error && <p className="diagnostic-error" role="alert">{error}</p>}
        <div className="registration-actions">
          <button className="button" type="submit" disabled={pending}>Зарегистрироваться</button>
          <a className="button button--secondary" href="?login=1">Войти</a>
          {assessmentId && (
            <a className="button button--secondary" href={`?assessment=${encodeURIComponent(assessmentId)}`}>
              Вернуться к результату
            </a>
          )}
        </div>
      </form>
    </main>
  );
}
