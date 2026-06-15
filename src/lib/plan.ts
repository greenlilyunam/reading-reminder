import type { Book, ReadingPlanItem, StageKey } from "./types";

export const PLAN_START = "2026-06-16";
export const PLAN_END = "2026-08-30";

export const stageMeta: Record<
  StageKey,
  { title: string; goal: string; start: string; end: string; tone: string }
> = {
  world: {
    title: "第一阶段：认识世界与理性判断",
    goal: "建立事实意识、数据思维、系统思维、判断力和证据意识。",
    start: "2026-06-16",
    end: "2026-07-10",
    tone: "用证据、系统和概率重新校准判断。",
  },
  society: {
    title: "第二阶段：理解社会与他人",
    goal: "理解中国社会、人际关系、群体心理、历史视角和价值判断。",
    start: "2026-07-11",
    end: "2026-08-05",
    tone: "把人放回关系、历史和群体之中理解。",
  },
  self: {
    title: "第三阶段：建立自我原则体系",
    goal: "建立沟通方式、边界感、生命意义感和设计思维，形成个人原则体系。",
    start: "2026-08-06",
    end: "2026-08-30",
    tone: "从知识走向行动，从行动沉淀原则。",
  },
};

export const books: Book[] = [
  {
    id: "facts",
    title: "事实",
    author: "汉斯・罗斯林",
    category: "数据与事实思维",
    stage: "world",
    description: "练习用数据、趋势和比例感看世界。",
    start_date: "2026-06-16",
    end_date: "2026-06-21",
    total_days: 6,
  },
  {
    id: "systems",
    title: "系统之美",
    author: "德内拉・梅多斯",
    category: "系统与复杂问题",
    stage: "world",
    description: "理解反馈循环、系统结构和杠杆点。",
    start_date: "2026-06-22",
    end_date: "2026-06-27",
    total_days: 6,
  },
  {
    id: "thinking-fast-slow",
    title: "思考，快与慢",
    author: "丹尼尔・卡尼曼",
    category: "心理与自我理解",
    stage: "world",
    description: "识别直觉、偏见和判断中的盲点。",
    start_date: "2026-06-28",
    end_date: "2026-07-03",
    total_days: 6,
  },
  {
    id: "art-of-statistics",
    title: "统计学的艺术",
    author: "大卫・斯皮格哈尔特",
    category: "数据与事实思维",
    stage: "world",
    description: "用统计思维看证据、风险和不确定性。",
    start_date: "2026-07-04",
    end_date: "2026-07-10",
    total_days: 7,
  },
  {
    id: "earthbound-china",
    title: "乡土中国",
    author: "费孝通",
    category: "社会与人际关系",
    stage: "society",
    description: "理解差序格局、礼治和中国社会结构。",
    start_date: "2026-07-11",
    end_date: "2026-07-16",
    total_days: 6,
  },
  {
    id: "social-animal",
    title: "社会性动物",
    author: "埃利奥特・阿伦森",
    category: "社会与人际关系",
    stage: "society",
    description: "理解群体影响、态度改变和社会心理。",
    start_date: "2026-07-17",
    end_date: "2026-07-22",
    total_days: 6,
  },
  {
    id: "sapiens",
    title: "人类简史",
    author: "尤瓦尔・赫拉利",
    category: "历史与文明",
    stage: "society",
    description: "用长时段视角理解文明、叙事和制度。",
    start_date: "2026-07-23",
    end_date: "2026-07-29",
    total_days: 7,
  },
  {
    id: "justice",
    title: "公正：该如何做是好？",
    author: "迈克尔・桑德尔",
    category: "社会与人际关系",
    stage: "society",
    description: "练习价值判断、公共讨论和伦理推理。",
    start_date: "2026-07-30",
    end_date: "2026-08-05",
    total_days: 7,
  },
  {
    id: "nvc",
    title: "非暴力沟通",
    author: "马歇尔・卢森堡",
    category: "沟通与边界",
    stage: "self",
    description: "把评价转成观察、感受、需要和请求。",
    start_date: "2026-08-06",
    end_date: "2026-08-11",
    total_days: 6,
  },
  {
    id: "courage",
    title: "被讨厌的勇气",
    author: "岸见一郎、古贺史健",
    category: "心理与自我理解",
    stage: "self",
    description: "理解课题分离、边界和自我接纳。",
    start_date: "2026-08-12",
    end_date: "2026-08-17",
    total_days: 6,
  },
  {
    id: "meaning",
    title: "活出生命的意义",
    author: "维克多・弗兰克尔",
    category: "自我成长",
    stage: "self",
    description: "从困境、选择和责任中理解意义感。",
    start_date: "2026-08-18",
    end_date: "2026-08-23",
    total_days: 6,
  },
  {
    id: "designing-design",
    title: "设计中的设计",
    author: "原研哉",
    category: "设计与创造",
    stage: "self",
    description: "用再设计视角观察日常、信息和关系。",
    start_date: "2026-08-24",
    end_date: "2026-08-30",
    total_days: 7,
  },
];

export function buildReadingPlan(): ReadingPlanItem[] {
  return books.flatMap((book) => {
    return getDatesBetween(book.start_date, book.end_date).map((date, index) => ({
      id: `${date}-${book.id}`,
      date,
      book_id: book.id,
      stage: book.stage,
      task: `阅读《${book.title}》第 ${index + 1}/${book.total_days} 天：记录核心观点，并转化为解释、例子、应用和原则。`,
      is_completed: false,
    }));
  });
}

export function getDatesBetween(start: string, end: string) {
  const result: string[] = [];
  const cursor = parseDate(start);
  const last = parseDate(end);

  while (cursor <= last) {
    result.push(formatDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return result;
}

export function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatCnDate(value: string) {
  const date = parseDate(value);
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
}

export function todayKey() {
  const today = formatDate(new Date());
  if (today < PLAN_START) return PLAN_START;
  if (today > PLAN_END) return PLAN_END;
  return today;
}

export function getPlanForDate(date: string) {
  return buildReadingPlan().find((item) => item.date === date) ?? buildReadingPlan()[0];
}

export function getBook(bookId: string) {
  return books.find((book) => book.id === bookId) ?? books[0];
}

export function getStageForDate(date: string) {
  if (date <= stageMeta.world.end) return "world";
  if (date <= stageMeta.society.end) return "society";
  return "self";
}

export function getWeekRange(date: string) {
  const day = parseDate(date);
  const dayNumber = day.getDay() || 7;
  const start = new Date(day);
  start.setDate(day.getDate() - dayNumber + 1);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return {
    start: formatDate(start),
    end: formatDate(end),
  };
}

export function getWeekOptions() {
  const options = [];
  let cursor = parseDate(PLAN_START);
  const last = parseDate(PLAN_END);

  while (cursor <= last) {
    const start = formatDate(cursor);
    const endDate = new Date(cursor);
    endDate.setDate(endDate.getDate() + 6);
    const end = formatDate(endDate > last ? last : endDate);
    options.push({ start, end, label: `${formatCnDate(start)} - ${formatCnDate(end)}` });
    cursor.setDate(cursor.getDate() + 7);
  }

  return options;
}
