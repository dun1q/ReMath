import React, { useState } from "react";
import { demoPassword, getRegistration, loginStudent } from "./diagnosticApi.js";

export function LoginPage({ onLoggedIn }) {
  const [signedIn] = useState(() => Boolean(getRegistration()));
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
      await loginStudent({ email: fields.get("email"), password: fields.get("password") });
      form.reset();
      onLoggedIn();
    } catch (failure) {
      setError(failure.message || "Не удалось войти. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page container diagnostic">
      <div className="page-head">
        <h1 className="page-head__title">Вход</h1>
      </div>
      {signedIn ? (
        <a className="button" href="?profile=1">Открыть личный кабинет</a>
      ) : (
        <form className="card registration-card" onSubmit={handleSubmit}>
          <p className="task__hint" id="login-demo">
            Введите почту, которую указали при регистрации в этом браузере. Пароль для демо — <code>{demoPassword}</code>.
          </p>
          <div>
            <label className="task__label" htmlFor="login-email">Электронная почта</label>
            <input
              className="task__input"
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              disabled={pending}
              required
            />
          </div>
          <div>
            <label className="task__label" htmlFor="login-password">Пароль</label>
            <input
              className="task__input"
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              aria-describedby="login-demo"
              disabled={pending}
              required
            />
          </div>
          {error && <p className="diagnostic-error" role="alert">{error}</p>}
          <div className="registration-actions">
            <button className="button" type="submit" disabled={pending}>Войти</button>
            <a className="button button--secondary" href="?register=1">Зарегистрироваться</a>
          </div>
        </form>
      )}
    </main>
  );
}
