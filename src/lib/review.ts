import type { MasteryLevel, ReviewResult } from "./types";
import { formatDate, parseDate } from "./plan";

export const masteryLabels: Record<MasteryLevel, string> = {
  first_contact: "初次接触",
  basic_understanding: "基本理解",
  can_explain: "可以解释",
  can_apply: "可以应用",
  internalized: "已经内化",
};

export const reviewResultLabels: Record<ReviewResult, string> = {
  forgot: "忘记了",
  vague: "有点印象",
  remembered: "基本记得",
  clear: "能清楚解释",
  applied: "能实际应用",
};

export const reviewIntervals: Record<ReviewResult, number> = {
  forgot: 1,
  vague: 3,
  remembered: 7,
  clear: 14,
  applied: 30,
};

export function getNextReviewDate(result: ReviewResult, baseDate: string) {
  const date = parseDate(baseDate);
  date.setDate(date.getDate() + reviewIntervals[result]);
  return formatDate(date);
}

export function getMasteryAfterReview(result: ReviewResult): MasteryLevel {
  const map: Record<ReviewResult, MasteryLevel> = {
    forgot: "first_contact",
    vague: "basic_understanding",
    remembered: "can_explain",
    clear: "can_explain",
    applied: "can_apply",
  };
  return map[result];
}
