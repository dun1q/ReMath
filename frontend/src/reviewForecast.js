export const defaultThreshold = 70;

const dayMillis = 86400000;

function dayOf(timestamp) {
  return timestamp.slice(0, 10);
}

function addDays(date, days) {
  return new Date(Date.parse(date) + days * dayMillis).toISOString().slice(0, 10);
}

function decayFor(score) {
  return score > defaultThreshold ? Math.log(score / defaultThreshold) / 3 : 0.045;
}

// These numbers illustrate the UI until the Go API supplies its forecast model.
export function recommendReviewDate(completedAt, score, threshold) {
  const days = score <= threshold ? 1 : Math.max(1, Math.floor(Math.log(score / threshold) / decayFor(score) + 1e-8));
  return addDays(dayOf(completedAt), days);
}

export function buildProgress(topicTitle, results, thresholdPercent, nextReviewDate) {
  const checks = results.map(({ completedAt, scorePercent }) => ({ date: dayOf(completedAt), scorePercent }));
  const last = checks.at(-1);
  if (!last) return { topicTitle, thresholdPercent, nextReviewDate: null, checks, forecast: [] };

  const interval = Math.max(0, (Date.parse(nextReviewDate) - Date.parse(last.date)) / dayMillis);
  const horizon = Math.max(10, interval + 5);
  const step = Math.max(1, Math.ceil(horizon / 40));
  const days = new Set([0, interval, horizon]);
  for (let day = step; day < horizon; day += step) days.add(day);
  const rate = decayFor(last.scorePercent);
  const forecast = [...days].sort((a, b) => a - b).map((day) => ({
    date: addDays(last.date, day),
    scorePercent: Math.round(last.scorePercent * Math.exp(-rate * day) * 10) / 10,
  }));
  return { topicTitle, thresholdPercent, nextReviewDate, checks, forecast };
}
