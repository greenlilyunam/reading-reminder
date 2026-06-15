import { books, buildReadingPlan, getBook, getDatesBetween, getStageForDate, getWeekRange } from "./plan";
import type { AppData, Book, Checkin, KnowledgeCard, MasteryLevel } from "./types";

export type DashboardStats = {
  totalReadingDays: number;
  streakDays: number;
  totalMinutes: number;
  weekMinutes: number;
  weekReadingDays: number;
  weekCards: number;
  weekExperiments: number;
  dueReviewCount: number;
  reviewedCardsCount: number;
  completedExperiments: number;
  principlesCount: number;
  currentStageProgress: number;
  totalProgress: number;
  bookProgress: Array<{ book: Book; completed: number; total: number; percent: number }>;
  masteryDistribution: Array<{ level: MasteryLevel; count: number }>;
  heatmap: Array<{ date: string; minutes: number; level: number }>;
  weeklyLine: Array<{ date: string; minutes: number }>;
};

export function getStats(data: AppData, today: string): DashboardStats {
  const plan = buildReadingPlan();
  const checkinsByDate = new Map(data.checkins.map((item) => [item.date, item]));
  const completedDates = new Set(data.checkins.filter((item) => item.reading_minutes > 0).map((item) => item.date));
  const currentStage = getStageForDate(today);
  const stagePlan = plan.filter((item) => item.stage === currentStage);
  const totalCompleted = plan.filter((item) => completedDates.has(item.date)).length;
  const stageCompleted = stagePlan.filter((item) => completedDates.has(item.date)).length;
  const week = getWeekRange(today);
  const weekDates = getDatesBetween(week.start, week.end);
  const weekCheckins = data.checkins.filter((item) => item.date >= week.start && item.date <= week.end);

  const bookProgress = books.map((book) => {
    const bookPlan = plan.filter((item) => item.book_id === book.id);
    const completed = bookPlan.filter((item) => completedDates.has(item.date)).length;
    return {
      book,
      completed,
      total: bookPlan.length,
      percent: Math.round((completed / bookPlan.length) * 100),
    };
  });

  const heatmap = plan.map((item) => {
    const minutes = checkinsByDate.get(item.date)?.reading_minutes ?? 0;
    return {
      date: item.date,
      minutes,
      level: minutes === 0 ? 0 : minutes < 20 ? 1 : minutes < 45 ? 2 : minutes < 75 ? 3 : 4,
    };
  });

  return {
    totalReadingDays: completedDates.size,
    streakDays: getStreak(data.checkins, today),
    totalMinutes: sum(data.checkins.map((item) => item.reading_minutes)),
    weekMinutes: sum(weekCheckins.map((item) => item.reading_minutes)),
    weekReadingDays: new Set(weekCheckins.map((item) => item.date)).size,
    weekCards: data.knowledgeCards.filter((item) => item.created_at.slice(0, 10) >= week.start).length,
    weekExperiments: data.applicationExperiments.filter(
      (item) => item.status === "completed" && item.updated_at.slice(0, 10) >= week.start,
    ).length,
    dueReviewCount: data.knowledgeCards.filter((item) => item.next_review_date <= today).length,
    reviewedCardsCount: new Set(data.reviewLogs.map((item) => item.knowledge_card_id)).size,
    completedExperiments: data.applicationExperiments.filter((item) => item.status === "completed").length,
    principlesCount: data.principles.length,
    currentStageProgress: Math.round((stageCompleted / stagePlan.length) * 100),
    totalProgress: Math.round((totalCompleted / plan.length) * 100),
    bookProgress,
    masteryDistribution: getMasteryDistribution(data.knowledgeCards),
    heatmap,
    weeklyLine: weekDates.map((date) => ({ date, minutes: checkinsByDate.get(date)?.reading_minutes ?? 0 })),
  };
}

export function getCheckinForDate(data: AppData, date: string) {
  return data.checkins.find((item) => item.date === date);
}

export function getCardsForDate(data: AppData, date: string) {
  return data.knowledgeCards.filter((item) => item.created_at.slice(0, 10) === date);
}

export function getBookTitle(bookId: string) {
  return getBook(bookId).title;
}

function getStreak(checkins: Checkin[], today: string) {
  const dates = new Set(checkins.filter((item) => item.reading_minutes > 0).map((item) => item.date));
  let streak = 0;
  const cursor = new Date(`${today}T00:00:00`);

  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function getMasteryDistribution(cards: KnowledgeCard[]) {
  const levels: MasteryLevel[] = [
    "first_contact",
    "basic_understanding",
    "can_explain",
    "can_apply",
    "internalized",
  ];
  return levels.map((level) => ({
    level,
    count: cards.filter((card) => card.mastery_level === level).length,
  }));
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}
