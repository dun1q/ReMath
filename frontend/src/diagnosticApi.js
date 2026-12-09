import { topicCatalog } from "./topicCatalog.js";
import { buildProgress, defaultThreshold, recommendReviewDate } from "./reviewForecast.js";

const storageKey = "remath:guest-diagnostic:v1";
const guestLifetime = 72 * 60 * 60 * 1000;
const firstTopic = topicCatalog[0];
export const demoPassword = "remath-demo";

function readState() {
  const saved = localStorage.getItem(storageKey);
  const state = saved ? JSON.parse(saved) : {};
  // The first demo stored the guest attempt directly.
  return state.assessmentId ? { attempt: state } : state;
}

function writeState(state) {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function activeRegistration(state) {
  // Accounts from before the login screen were created with an active session.
  return state.signedIn === false ? null : state.registration;
}

function findGuestAttempt(assessmentId, state = readState()) {
  const { attempt } = state;
  if (!attempt || Date.now() >= attempt.expiresAt) {
    return null;
  }
  return !assessmentId || assessmentId === attempt.assessmentId ? attempt : null;
}

function requireAttempt(assessmentId, state) {
  const studentAttempt = activeRegistration(state)
    ? state.studentAttempts?.find((attempt) => attempt.assessmentId === assessmentId)
    : null;
  const attempt = studentAttempt ?? findGuestAttempt(assessmentId, state);
  if (!attempt) {
    const error = new Error("Срок гостевой проверки истёк или попытка недоступна.");
    error.code = "assessment_not_found";
    throw error;
  }
  return attempt;
}

function save(attempt, state) {
  if (attempt.expiresAt !== undefined) {
    writeState({ ...state, attempt });
    return snapshot(attempt);
  }

  const studentAttempts = [...(state.studentAttempts ?? [])];
  const index = studentAttempts.findIndex(({ assessmentId }) => assessmentId === attempt.assessmentId);
  if (index >= 0) studentAttempts[index] = attempt;
  else studentAttempts.push(attempt);

  writeState({ ...state, studentAttempts });
  return snapshot(attempt);
}

function requireTopic(topicId) {
  const topic = topicCatalog.find(({ id }) => id === topicId);
  if (!topic) {
    const error = new Error("Тема не найдена.");
    error.code = "topic_not_found";
    throw error;
  }
  return topic;
}

function tasksFor(attempt) {
  const topic = requireTopic(attempt.topicId ?? firstTopic.id);
  return attempt.taskIds
    ? attempt.taskIds.map((id) => topic.tasks.find(({ task }) => task.id === id))
    : topic.tasks;
}

function estimatedMinutes(assessmentType) {
  return assessmentType === "review" ? 8 : 10;
}

function snapshot(attempt) {
  const { assessmentId, status, answers, completedAt } = attempt;
  const topicTitle = requireTopic(attempt.topicId ?? firstTopic.id).title;
  const assessment = { assessmentId, topicTitle, status };
  if (status === "abandoned") {
    return assessment;
  }
  const assessmentType = attempt.assessmentType ?? "diagnostic";
  const tasks = tasksFor(attempt);
  if (status === "in_progress") {
    return {
      ...assessment,
      assessmentType,
      position: answers.length + 1,
      totalTasks: tasks.length,
      estimatedMinutes: estimatedMinutes(assessmentType),
      task: tasks[answers.length].task,
    };
  }

  const conceptResults = tasks.map(({ task, correctAnswer }, index) => ({
    taskId: task.id,
    concept: task.concept,
    correct: answers[index] === correctAnswer,
  }));
  const maxPoints = tasks.reduce((sum, { points }) => sum + points, 0);
  const earnedPoints = tasks.reduce((sum, { points }, index) => (
    sum + (conceptResults[index].correct ? points : 0)
  ), 0);
  const scorePercent = Math.round(1000 * earnedPoints / maxPoints) / 10;

  const thresholdPercent = attempt.thresholdPercent ?? defaultThreshold;
  return {
    ...assessment,
    assessmentType,
    totalTasks: tasks.length,
    correctCount: conceptResults.filter(({ correct }) => correct).length,
    scorePercent,
    thresholdPercent,
    completedAt,
    recommendedReviewDate: recommendReviewDate(completedAt, scorePercent, thresholdPercent),
    conceptResults,
  };
}

function normalizeAnswer(task, answer) {
  if (task.answerType === "single_choice") {
    if (!task.options.some(({ id }) => id === answer.selectedOptionId)) {
      throw new Error("Выберите один из вариантов ответа.");
    }
    return answer.selectedOptionId;
  }

  const value = answer.value?.trim() ?? "";
  const parsed = Number(value.replace(",", "."));
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value) || !Number.isFinite(parsed)) {
    throw new Error("Введите число. Можно использовать точку или запятую.");
  }
  return parsed;
}

export async function startGuestDiagnostic() {
  const state = readState();
  const attempt = findGuestAttempt(undefined, state);
  if (attempt?.status === "in_progress") {
    return snapshot(attempt);
  }
  return save({
    assessmentId: globalThis.crypto.randomUUID(),
    topicId: firstTopic.id,
    assessmentType: "diagnostic",
    status: "in_progress",
    expiresAt: Date.now() + guestLifetime,
    answers: [],
  }, state);
}

export async function getAssessment(assessmentId) {
  return loadAssessment(assessmentId, readState());
}

function loadAssessment(assessmentId, state) {
  if (state.savedResult && state.savedResult.assessmentId === assessmentId && activeRegistration(state)) {
    return { ...state.savedResult, assessmentType: "diagnostic" };
  }
  return snapshot(requireAttempt(assessmentId, state));
}

export async function submitAnswer(assessmentId, taskId, answer) {
  const state = readState();
  const attempt = requireAttempt(assessmentId, state);
  const tasks = tasksFor(attempt);
  const position = tasks.findIndex(({ task }) => task.id === taskId);
  if (attempt.status === "abandoned" || position < 0 || position > attempt.answers.length) {
    throw new Error("Задание недоступно. Обновите страницу.");
  }
  const normalized = normalizeAnswer(tasks[position].task, answer);
  if (position < attempt.answers.length) {
    if (attempt.answers[position] !== normalized) {
      throw new Error("Ответ уже сохранён. Обновите страницу.");
    }
    return snapshot(attempt);
  }

  attempt.answers.push(normalized);
  if (attempt.answers.length === tasks.length) {
    attempt.status = "completed";
    attempt.completedAt = new Date().toISOString();
    attempt.thresholdPercent = attempt.expiresAt === undefined
      ? activeRegistration(state).student.thresholdPercent
      : defaultThreshold;
  }
  return save(attempt, state);
}

export async function abandonAssessment(assessmentId) {
  const state = readState();
  const attempt = requireAttempt(assessmentId, state);
  if (attempt.status === "completed") {
    throw new Error("Проверка уже завершена.");
  }
  return save({ ...attempt, status: "abandoned" }, state);
}

export async function registerStudent({ displayName, email, password, guestAssessmentId }) {
  const name = displayName.trim();
  const address = email.trim().toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !password) {
    throw new Error("Проверьте имя, электронную почту и пароль.");
  }

  const state = readState();
  if (state.registration) {
    if (state.registration.student.email === address) {
      throw new Error("На эту почту уже зарегистрирован аккаунт.");
    }
    throw new Error("В этом браузере уже есть демо-аккаунт. Войдите с его почтой.");
  }

  const attempt = findGuestAttempt(guestAssessmentId, state);
  const savedResult = attempt?.status === "completed" ? snapshot(attempt) : null;
  const registration = {
    student: {
      id: globalThis.crypto.randomUUID(),
      displayName: name,
      email: address,
      thresholdPercent: defaultThreshold,
    },
    guestResult: savedResult
      ? { status: "imported", assessmentId: savedResult.assessmentId }
      : { status: guestAssessmentId ? "unavailable" : "none" },
  };
  const remainingAttempt = savedResult ? null : state.attempt;
  // Persist the account and transferred result together. The demo never stores passwords.
  const updated = { attempt: remainingAttempt, registration, savedResult, signedIn: true };
  writeState(updated);
  return { ...registration, student: profileFor(updated, registration.student) };
}

export function getRegistration() {
  const state = readState();
  const registration = activeRegistration(state);
  return registration ? { registration, savedResult: state.savedResult } : null;
}

export async function loginStudent({ email, password }) {
  const state = readState();
  const student = state.registration?.student;
  if (!student || student.email !== email.trim().toLowerCase() || password !== demoPassword) {
    const error = new Error("Неверная почта или пароль.");
    error.code = "invalid_credentials";
    throw error;
  }
  writeState({ ...state, signedIn: true });
  return profileFor(state, student);
}

export async function logoutStudent() {
  const state = readState();
  if (activeRegistration(state)) {
    writeState({ ...state, signedIn: false });
  }
}

function requireStudent(state, message = "Для просмотра личного кабинета нужен аккаунт.") {
  const registration = activeRegistration(state);
  if (!registration) {
    const error = new Error(message);
    error.code = "authentication_required";
    throw error;
  }
  return registration.student;
}

export async function getStudentProfile() {
  const state = readState();
  return profileFor(state, requireStudent(state));
}

function profileFor(state, student) {
  const hasDiagnostic = Boolean(state.savedResult) || state.studentAttempts?.some(({ status }) => status === "completed");
  const thresholdStatus = state.thresholdConfigured ? "locked" : hasDiagnostic ? "available" : "waiting_for_diagnostic";
  return { ...student, thresholdStatus };
}

export async function setStudentThreshold({ thresholdPercent }) {
  const state = readState();
  const student = profileFor(state, requireStudent(state));
  if (student.thresholdStatus === "locked") throw new Error("Порог уже сохранён.");
  if (student.thresholdStatus === "waiting_for_diagnostic") throw new Error("Сначала завершите первичную диагностику.");
  if (!Number.isInteger(thresholdPercent) || thresholdPercent < 50 || thresholdPercent > 95) {
    throw new Error("Укажите целое число от 50 до 95.");
  }
  const updatedStudent = { ...state.registration.student, thresholdPercent };
  const updated = { ...state, thresholdConfigured: true, registration: { ...state.registration, student: updatedStudent } };
  writeState(updated);
  return profileFor(updated, updatedStudent);
}

function completedResults(state) {
  const entries = (state.studentAttempts ?? [])
    .filter((attempt) => attempt.status === "completed")
    .map((attempt) => ({ topicId: attempt.topicId, result: snapshot(attempt) }));
  if (state.savedResult) {
    entries.push({
      topicId: firstTopic.id,
      result: { ...state.savedResult, assessmentType: "diagnostic" },
    });
  }
  return entries.sort((a, b) => b.result.completedAt.localeCompare(a.result.completedAt));
}

export async function getAssessmentHistory() {
  const state = readState();
  requireStudent(state);
  return {
    items: completedResults(state).map(({ topicId, result }) => {
      const { assessmentId, topicTitle, assessmentType, completedAt, scorePercent, recommendedReviewDate } = result;
      return { assessmentId, topicId, topicTitle, assessmentType, completedAt, scorePercent, recommendedReviewDate };
    }),
  };
}

function today() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function topicView(topic, state, history) {
  const latest = history.find(({ topicId }) => topicId === topic.id)?.result;
  const threshold = state.registration.student.thresholdPercent;
  const nextReviewDate = latest ? currentReviewDate(latest, threshold) : null;
  const active = state.studentAttempts?.some(({ topicId, status }) => topicId === topic.id && status === "in_progress");
  return {
    topicId: topic.id,
    title: topic.title,
    position: topicCatalog.indexOf(topic) + 1,
    lastAssessment: latest ? { completedAt: latest.completedAt, scorePercent: latest.scorePercent } : null,
    nextReviewDate,
    canStartAssessment: Boolean(active) || !nextReviewDate || nextReviewDate <= today(),
    taskCount: latest ? 5 : 6,
    estimatedMinutes: estimatedMinutes(latest ? "review" : "diagnostic"),
  };
}

function currentReviewDate(result, threshold) {
  return result.thresholdPercent === threshold
    ? result.recommendedReviewDate
    : recommendReviewDate(result.completedAt, result.scorePercent, threshold);
}

export async function getStudentTopicProgress(topicId) {
  const state = readState();
  const { thresholdPercent } = requireStudent(state);
  const topic = requireTopic(topicId);
  const results = completedResults(state)
    .filter((entry) => entry.topicId === topicId)
    .map(({ result }) => result)
    .reverse();
  const last = results.at(-1);
  return buildProgress(topic.title, results, thresholdPercent, last ? currentReviewDate(last, thresholdPercent) : null);
}

export async function getAssessmentProgress(assessmentId) {
  const state = readState();
  const assessment = loadAssessment(assessmentId, state);
  if (assessment.status !== "completed") throw new Error("Прогноз появится после завершения проверки.");

  const history = activeRegistration(state) ? completedResults(state) : [];
  const index = history.findIndex(({ result }) => result.assessmentId === assessmentId);
  const results = index < 0 ? [assessment] : history.slice(index)
    .filter(({ topicId }) => topicId === history[index].topicId)
    .map(({ result }) => result)
    .reverse();
  return buildProgress(assessment.topicTitle, results, assessment.thresholdPercent, assessment.recommendedReviewDate);
}

export async function getTopics() {
  const state = readState();
  requireStudent(state, "Войдите, чтобы просмотреть темы.");
  const history = completedResults(state);
  return {
    block: {
      id: "sets",
      title: "Множество",
      items: topicCatalog.map((topic) => topicView(topic, state, history)),
    },
  };
}

export async function getStudentDashboard() {
  const state = readState();
  const student = requireStudent(state, "Войдите, чтобы просмотреть рекомендации.");
  const history = completedResults(state);
  const date = today();
  const topics = topicCatalog
    .map((topic) => topicView(topic, state, history))
    .filter(({ lastAssessment }) => lastAssessment);
  const byReviewDate = [...topics].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  const dueTopicIds = byReviewDate
    .filter(({ nextReviewDate }) => nextReviewDate <= date)
    .map(({ topicId }) => topicId);

  return {
    today: date,
    thresholdPercent: student.thresholdPercent,
    topics,
    dueTopicIds,
    nextReviewDate: dueTopicIds.length === 0 ? byReviewDate[0]?.nextReviewDate ?? null : null,
  };
}

export async function startTopicAssessment(topicId) {
  const state = readState();
  requireStudent(state, "Войдите, чтобы начать проверку.");
  const topic = requireTopic(topicId);
  const active = state.studentAttempts?.find((attempt) => attempt.topicId === topicId && attempt.status === "in_progress");
  if (active) return snapshot(active);

  const history = completedResults(state).filter((entry) => entry.topicId === topicId);
  const view = topicView(topic, state, history);
  if (!view.canStartAssessment) {
    const error = new Error("Дата повторной проверки ещё не наступила.");
    error.code = "review_too_early";
    error.availableFrom = view.nextReviewDate;
    throw error;
  }

  const lastUsed = new Map();
  for (const { result } of history) {
    for (const { taskId } of result.conceptResults) {
      if (!lastUsed.has(taskId)) lastUsed.set(taskId, result.completedAt);
    }
  }
  const taskIds = topic.tasks.map(({ task }) => task.id)
    .sort((a, b) => (lastUsed.get(a) ?? "").localeCompare(lastUsed.get(b) ?? ""))
    .slice(0, view.taskCount);
  return save({
    assessmentId: globalThis.crypto.randomUUID(),
    topicId,
    assessmentType: view.lastAssessment ? "review" : "diagnostic",
    status: "in_progress",
    taskIds,
    answers: [],
  }, state);
}
