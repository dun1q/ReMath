import React from "react";
import nextIcon from "../../markup/images/next.svg";
import forecastGraphic from "../../markup/images/forecast.svg";
import theme1Icon from "../../markup/images/tema1.svg";
import theme2Icon from "../../markup/images/tema2.svg";
import theme3Icon from "../../markup/images/tema3.svg";

export function GuestPage({ pending, error, onStart }) {
  return (
    <main className="guest container">
      <section className="intro" aria-labelledby="intro-title">
        <div className="intro__copy">
          <h1 className="intro__title" id="intro-title">Помните выученное дольше</h1>
          <p className="intro__text">ReMath проверяет, что вы помните по теме, и подсказывает, когда пора её повторить, пока знания не упали ниже вашего порога.</p>
          <button className="button button--diagnostic" type="button" onClick={onStart} disabled={pending}>
            Пройти первичную диагностику
            <img src={nextIcon} alt="" width="16" height="16" />
          </button>
          {error && <p className="diagnostic-error" role="alert">{error}</p>}
          <p className="intro__note">Без регистрации · 6 заданий · около 10 минут</p>
        </div>
  
        <figure className="card forecast" aria-labelledby="forecast-title">
          <h2 className="guest__card-title" id="forecast-title">Как меняются знания</h2>
          <p className="forecast__subtitle">Пример прогноза · Что такое множество, базовые понятия</p>
          <div className="forecast__chart">
            <div className="forecast__ticks" aria-hidden="true">
              <span>100%</span><span>90%</span><span>80%</span><span>70%</span><span>60%</span>
            </div>
            <div className="forecast__plot" role="img" aria-label="Результаты проверок: 21 октября — 82%, 28 октября — 76%, 4 ноября — 75%. Прогноз достигает порога 70% к 10 ноября.">
              <img className="forecast__lines" src={forecastGraphic} alt="" />
              <span className="forecast__point forecast__point--first">82%</span>
              <span className="forecast__point forecast__point--second">76%</span>
              <span className="forecast__point forecast__point--third">75%</span>
              <span className="forecast__callout">Рекомендуемая дата<small>10 ноября</small></span>
              <span className="forecast__threshold">Порог 70%</span>
            </div>
            <div className="forecast__dates" aria-hidden="true">
              <span>21 октября</span><span>28 октября</span><span>4 ноября</span><span>10 ноября</span><span>2 декабря</span>
            </div>
          </div>
          <ul className="forecast__legend">
            <li><span className="forecast__key forecast__key--result"></span>Результаты проверок</li>
            <li><span className="forecast__key forecast__key--model"></span>Прогноз модели</li>
            <li><span className="forecast__key forecast__key--threshold"></span>Выбранный порог · 70%</li>
          </ul>
          <figcaption className="forecast__caption">Пример показывает, когда стоит повторить тему, чтобы не опуститься ниже порога.</figcaption>
        </figure>
      </section>
  
      <section aria-labelledby="steps-title">
        <h2 className="guest__section-title" id="steps-title">Как это работает</h2>
        <ol className="guest__cards">
          <li className="card">
            <span className="step-number" aria-hidden="true">1</span>
            <h3 className="guest__card-title">Пройдите диагностику</h3>
            <p>Шесть заданий по первой теме покажут, что вы помните сейчас</p>
          </li>
          <li className="card">
            <span className="step-number" aria-hidden="true">2</span>
            <h3 className="guest__card-title">Узнайте дату повторения</h3>
            <p>По результату ReMath считает прогноз и дату, когда уровень дойдет до вашего порога</p>
          </li>
          <li className="card">
            <span className="step-number" aria-hidden="true">3</span>
            <h3 className="guest__card-title">Повторяйте вовремя</h3>
            <p>Возвращайтесь к теме в рекомендованный день. После проверки прогноз обновится.</p>
          </li>
        </ol>
      </section>
  
      <section aria-labelledby="benefits-title">
        <h2 className="guest__section-title" id="benefits-title">Зачем повторять с ReMath</h2>
        <ul className="guest__cards">
          <li className="card">
            <img src={theme1Icon} alt="" width="34" height="34" />
            <h3 className="guest__card-title">Только нужные повторения</h3>
            <p>Вы видите, какие темы пора повторить сегодня, а какие подождут</p>
          </li>
          <li className="card">
            <img src={theme3Icon} alt="" width="34" height="34" />
            <h3 className="guest__card-title">Понятный прогноз</h3>
            <p>На графике видны результаты проверок, прогноз и линия порога</p>
          </li>
          <li className="card">
            <img src={theme2Icon} alt="" width="34" height="34" />
            <h3 className="guest__card-title">Ваш порог — от 50 до 95%</h3>
            <p>После первой диагностики вы выбираете уровень знаний, ниже которого темы не должны опускаться. По умолчанию 70%</p>
          </li>
        </ul>
      </section>
  
      <section className="card guest-cta" aria-labelledby="cta-title">
        <div>
          <h2 className="guest__section-title" id="cta-title">Узнайте, что вы помните сейчас</h2>
          <p>Начните с короткой диагностики — создавать аккаунт не нужно.</p>
        </div>
        <button className="button button--diagnostic" type="button" onClick={onStart} disabled={pending}>
          Пройти первичную диагностику
          <img src={nextIcon} alt="" width="16" height="16" />
        </button>
      </section>
    </main>
  );
}
