import { buildReadingPlan, formatDate, getBook } from "./plan";
import { getMasteryAfterReview, getNextReviewDate } from "./review";
import { getSupabaseBrowserClient, hasSupabaseEnv } from "./supabase";
import type {
  AppData,
  AppMode,
  ApplicationExperiment,
  AuthUser,
  Checkin,
  KnowledgeCard,
  Principle,
  ReviewLog,
  ReviewResult,
  UpsertCheckinInput,
  UpsertExperimentInput,
  UpsertKnowledgeCardInput,
  UpsertPrincipleInput,
  UpsertWeeklyReflectionInput,
  WeeklyReflection,
} from "./types";

const MOCK_STORAGE_KEY = "reading-growth-system-mock-data";
const MOCK_USER_KEY = "reading-growth-system-mock-user";

const emptyData: AppData = {
  checkins: [],
  knowledgeCards: [],
  reviewLogs: [],
  applicationExperiments: [],
  principles: [],
  weeklyReflections: [],
};

export function getAppMode(): AppMode {
  return hasSupabaseEnv() ? "supabase" : "mock";
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return user?.email ? { id: user.id, email: user.email, isMock: false } : null;
  }

  if (typeof window === "undefined") return null;
  const mockEmail = window.localStorage.getItem(MOCK_USER_KEY);
  return mockEmail ? { id: "mock-user", email: mockEmail, isMock: true } : null;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user?.email) throw new Error("登录失败，请检查邮箱和密码。");
    return { id: data.user.id, email: data.user.email, isMock: false };
  }

  window.localStorage.setItem(MOCK_USER_KEY, email);
  return { id: "mock-user", email, isMock: true };
}

export async function signUp(email: string, password: string): Promise<AuthUser> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (!data.user?.email) {
      return { id: "pending", email, isMock: false };
    }
    return { id: data.user.id, email: data.user.email, isMock: false };
  }

  window.localStorage.setItem(MOCK_USER_KEY, email);
  return { id: "mock-user", email, isMock: true };
}

export async function signOut() {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }

  window.localStorage.removeItem(MOCK_USER_KEY);
}

export async function loadData(user: AuthUser): Promise<AppData> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || user.isMock) return loadMockData();

  const [checkins, cards, logs, experiments, principles, weekly] = await Promise.all([
    supabase.from("checkins").select("*").eq("user_id", user.id).order("date"),
    supabase.from("knowledge_cards").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("review_logs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("application_experiments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("principles").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("weekly_reflections").select("*").eq("user_id", user.id).order("week_start_date", { ascending: false }),
  ]);

  const error = checkins.error || cards.error || logs.error || experiments.error || principles.error || weekly.error;
  if (error) throw error;

  return {
    checkins: (checkins.data ?? []) as Checkin[],
    knowledgeCards: normalizeCards((cards.data ?? []) as KnowledgeCard[]),
    reviewLogs: (logs.data ?? []) as ReviewLog[],
    applicationExperiments: (experiments.data ?? []) as ApplicationExperiment[],
    principles: (principles.data ?? []) as Principle[],
    weeklyReflections: (weekly.data ?? []) as WeeklyReflection[],
  };
}

export async function saveCheckin(user: AuthUser, input: UpsertCheckinInput) {
  const now = new Date().toISOString();
  const record: Checkin = {
    id: input.id ?? crypto.randomUUID(),
    user_id: user.id,
    ...input,
    created_at: now,
    updated_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { data, error } = await supabase
      .from("checkins")
      .upsert(record, { onConflict: "user_id,date" })
      .select()
      .single();
    if (error) throw error;
    return data as Checkin;
  }

  const data = loadMockData();
  data.checkins = upsertByDate(data.checkins, record);
  saveMockData(data);
  return record;
}

export async function saveKnowledgeCard(user: AuthUser, input: UpsertKnowledgeCardInput) {
  const now = new Date().toISOString();
  const record: KnowledgeCard = {
    id: input.id ?? crypto.randomUUID(),
    user_id: user.id,
    review_count: input.review_count ?? 0,
    ...input,
    created_at: now,
    updated_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { data, error } = await supabase
      .from("knowledge_cards")
      .upsert(record)
      .select()
      .single();
    if (error) throw error;
    return data as KnowledgeCard;
  }

  const data = loadMockData();
  data.knowledgeCards = upsertById(data.knowledgeCards, record);
  saveMockData(data);
  return record;
}

export async function deleteKnowledgeCard(user: AuthUser, id: string) {
  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { error } = await supabase.from("knowledge_cards").delete().eq("user_id", user.id).eq("id", id);
    if (error) throw error;
    return;
  }

  const data = loadMockData();
  data.knowledgeCards = data.knowledgeCards.filter((item) => item.id !== id);
  saveMockData(data);
}

export async function completeReview(
  user: AuthUser,
  card: KnowledgeCard,
  result: ReviewResult,
  recallAnswer: string,
  applicationAnswer: string,
  reviewDate: string,
) {
  const now = new Date().toISOString();
  const nextReviewDate = getNextReviewDate(result, reviewDate);
  const updatedCard: KnowledgeCard = {
    ...card,
    mastery_level: getMasteryAfterReview(result),
    review_count: card.review_count + 1,
    next_review_date: nextReviewDate,
    updated_at: now,
  };
  const log: ReviewLog = {
    id: crypto.randomUUID(),
    user_id: user.id,
    knowledge_card_id: card.id,
    review_date: reviewDate,
    recall_answer: recallAnswer,
    application_answer: applicationAnswer,
    review_result: result,
    next_review_date: nextReviewDate,
    created_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const [cardResult, logResult] = await Promise.all([
      supabase.from("knowledge_cards").upsert(updatedCard),
      supabase.from("review_logs").insert(log),
    ]);
    if (cardResult.error) throw cardResult.error;
    if (logResult.error) throw logResult.error;
    return;
  }

  const data = loadMockData();
  data.knowledgeCards = upsertById(data.knowledgeCards, updatedCard);
  data.reviewLogs = upsertById(data.reviewLogs, log);
  saveMockData(data);
}

export async function saveExperiment(user: AuthUser, input: UpsertExperimentInput) {
  const now = new Date().toISOString();
  const record: ApplicationExperiment = {
    id: input.id ?? crypto.randomUUID(),
    user_id: user.id,
    ...input,
    created_at: now,
    updated_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { data, error } = await supabase
      .from("application_experiments")
      .upsert(record)
      .select()
      .single();
    if (error) throw error;
    return data as ApplicationExperiment;
  }

  const data = loadMockData();
  data.applicationExperiments = upsertById(data.applicationExperiments, record);
  saveMockData(data);
  return record;
}

export async function savePrinciple(user: AuthUser, input: UpsertPrincipleInput) {
  const now = new Date().toISOString();
  const record: Principle = {
    id: input.id ?? crypto.randomUUID(),
    user_id: user.id,
    ...input,
    created_at: now,
    updated_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { data, error } = await supabase.from("principles").upsert(record).select().single();
    if (error) throw error;
    return data as Principle;
  }

  const data = loadMockData();
  data.principles = upsertById(data.principles, record);
  saveMockData(data);
  return record;
}

export async function deletePrinciple(user: AuthUser, id: string) {
  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { error } = await supabase.from("principles").delete().eq("user_id", user.id).eq("id", id);
    if (error) throw error;
    return;
  }

  const data = loadMockData();
  data.principles = data.principles.filter((item) => item.id !== id);
  saveMockData(data);
}

export async function saveWeeklyReflection(user: AuthUser, input: UpsertWeeklyReflectionInput) {
  const now = new Date().toISOString();
  const record: WeeklyReflection = {
    id: input.id ?? crypto.randomUUID(),
    user_id: user.id,
    ...input,
    created_at: now,
    updated_at: now,
  };

  const supabase = getSupabaseBrowserClient();
  if (supabase && !user.isMock) {
    const { data, error } = await supabase
      .from("weekly_reflections")
      .upsert(record, { onConflict: "user_id,week_start_date" })
      .select()
      .single();
    if (error) throw error;
    return data as WeeklyReflection;
  }

  const data = loadMockData();
  data.weeklyReflections = upsertByWeek(data.weeklyReflections, record);
  saveMockData(data);
  return record;
}

export function buildCardFromCheckin(checkin: Checkin): UpsertKnowledgeCardInput {
  const book = getBook(checkin.book_id);
  return {
    book_id: checkin.book_id,
    source_checkin_id: checkin.id,
    concept_title: checkin.core_idea.slice(0, 36) || `${book.title}知识卡片`,
    original_idea: checkin.core_idea,
    my_explanation: checkin.my_explanation,
    problem_it_solves: checkin.problem_it_solves,
    limitation: checkin.limitation,
    life_example: checkin.life_example,
    counter_example: "",
    application_scenarios: checkin.design_ai_learning_application,
    design_ai_learning_connection: checkin.design_ai_learning_application,
    related_disciplines: checkin.interdisciplinary_connection
      ? checkin.interdisciplinary_connection.split(/[、,，]/).map((item) => item.trim()).filter(Boolean)
      : [book.category],
    related_principle_id: null,
    mastery_level: "first_contact",
    next_review_date: checkin.add_to_review_plan ? checkin.date : addDays(checkin.date, 3),
  };
}

export function loadMockData(): AppData {
  if (typeof window === "undefined") return emptyData;
  const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
  if (!raw) return emptyData;

  try {
    const data = JSON.parse(raw) as Partial<AppData>;
    return {
      checkins: data.checkins ?? [],
      knowledgeCards: normalizeCards(data.knowledgeCards ?? []),
      reviewLogs: data.reviewLogs ?? [],
      applicationExperiments: data.applicationExperiments ?? [],
      principles: data.principles ?? [],
      weeklyReflections: data.weeklyReflections ?? [],
    };
  } catch {
    return emptyData;
  }
}

export function exportMarkdown(data: AppData) {
  const sections = [
    "# 阅读思维成长系统导出",
    "## 每日打卡",
    ...data.checkins.map((item) => {
      const book = getBook(item.book_id);
      return `### ${item.date}《${book.title}》\n- 时长：${item.reading_minutes} 分钟\n- 核心观点：${item.core_idea}\n- 我的解释：${item.my_explanation}\n- 应用：${item.design_ai_learning_application}\n- 原则：${item.daily_principle}`;
    }),
    "## 知识卡片",
    ...data.knowledgeCards.map((item) => {
      const book = getBook(item.book_id);
      return `### ${item.concept_title}\n- 来源：《${book.title}》\n- 解释：${item.my_explanation}\n- 应用场景：${item.application_scenarios}`;
    }),
    "## 个人原则",
    ...data.principles.map((item) => `- ${item.content}`),
  ];

  return sections.join("\n\n");
}

export function exportCsv(data: AppData) {
  const header = ["date", "book", "minutes", "progress", "core_idea", "principle"];
  const rows = data.checkins.map((item) => [
    item.date,
    getBook(item.book_id).title,
    String(item.reading_minutes),
    item.reading_progress,
    item.core_idea,
    item.daily_principle,
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

function saveMockData(data: AppData) {
  window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(data));
}

function upsertById<T extends { id: string }>(items: T[], item: T) {
  const index = items.findIndex((existing) => existing.id === item.id);
  if (index === -1) return [item, ...items];
  return items.map((existing) => (existing.id === item.id ? item : existing));
}

function upsertByDate<T extends { date: string }>(items: T[], item: T) {
  const index = items.findIndex((existing) => existing.date === item.date);
  if (index === -1) return [item, ...items];
  return items.map((existing) => (existing.date === item.date ? { ...existing, ...item } : existing));
}

function upsertByWeek<T extends { week_start_date: string }>(items: T[], item: T) {
  const index = items.findIndex((existing) => existing.week_start_date === item.week_start_date);
  if (index === -1) return [item, ...items];
  return items.map((existing) => (existing.week_start_date === item.week_start_date ? { ...existing, ...item } : existing));
}

function normalizeCards(cards: KnowledgeCard[]) {
  return cards.map((card) => ({
    ...card,
    related_disciplines: Array.isArray(card.related_disciplines)
      ? card.related_disciplines
      : String(card.related_disciplines ?? "")
          .split(/[、,，]/)
          .map((item) => item.trim())
          .filter(Boolean),
  }));
}

function addDays(date: string, days: number) {
  const cursor = new Date(`${date}T00:00:00`);
  cursor.setDate(cursor.getDate() + days);
  return formatDate(cursor);
}

export function defaultCheckin(date: string): UpsertCheckinInput {
  const plan = buildReadingPlan().find((item) => item.date === date) ?? buildReadingPlan()[0];
  return {
    date,
    book_id: plan.book_id,
    reading_minutes: 30,
    reading_progress: "",
    core_idea: "",
    my_explanation: "",
    new_knowledge: "",
    reflection: "",
    problem_it_solves: "",
    limitation: "",
    life_example: "",
    design_ai_learning_application: "",
    interdisciplinary_connection: "",
    question: "",
    small_action: "",
    daily_principle: "",
    mood: "focused",
    create_knowledge_card: true,
    add_to_review_plan: true,
  };
}
