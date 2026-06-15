"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  PLAN_END,
  PLAN_START,
  books,
  buildReadingPlan,
  formatCnDate,
  getBook,
  getPlanForDate,
  getWeekOptions,
  getWeekRange,
  stageMeta,
  todayKey,
} from "@/lib/plan";
import { pickQuestion } from "@/lib/questions";
import { masteryLabels, reviewResultLabels } from "@/lib/review";
import { getCardsForDate, getCheckinForDate, getStats } from "@/lib/stats";
import {
  buildCardFromCheckin,
  completeReview,
  defaultCheckin,
  deleteKnowledgeCard,
  deletePrinciple,
  exportCsv,
  exportMarkdown,
  getAppMode,
  getCurrentUser,
  loadData,
  saveCheckin,
  saveExperiment,
  saveKnowledgeCard,
  savePrinciple,
  saveWeeklyReflection,
  signIn,
  signOut,
  signUp,
} from "@/lib/store";
import type {
  AppData,
  AuthUser,
  ExperimentStatus,
  KnowledgeCard,
  MasteryLevel,
  PrincipleCategory,
  ReviewResult,
  UpsertCheckinInput,
  UpsertExperimentInput,
  UpsertKnowledgeCardInput,
  UpsertPrincipleInput,
  UpsertWeeklyReflectionInput,
} from "@/lib/types";

type ViewKey =
  | "dashboard"
  | "plan"
  | "checkin"
  | "review"
  | "cards"
  | "lab"
  | "base"
  | "principles"
  | "weekly";

const emptyData: AppData = {
  checkins: [],
  knowledgeCards: [],
  reviewLogs: [],
  applicationExperiments: [],
  principles: [],
  weeklyReflections: [],
};

const views: Array<{ key: ViewKey; label: string; hint: string }> = [
  { key: "dashboard", label: "Dashboard", hint: "知识仪表盘" },
  { key: "plan", label: "Reading Plan", hint: "阅读计划" },
  { key: "checkin", label: "Daily Check-in", hint: "每日打卡" },
  { key: "review", label: "Review Center", hint: "复习中心" },
  { key: "cards", label: "Knowledge Cards", hint: "知识卡片" },
  { key: "lab", label: "Application Lab", hint: "应用实验" },
  { key: "base", label: "Knowledge Base", hint: "知识库" },
  { key: "principles", label: "Principles", hint: "个人原则" },
  { key: "weekly", label: "Weekly Reflection", hint: "周复盘" },
];

const moodOptions = [
  ["calm", "平静"],
  ["focused", "专注"],
  ["tired", "疲惫"],
  ["confused", "困惑"],
  ["inspired", "有启发"],
] as const;

const principleCategories: Array<[PrincipleCategory, string]> = [
  ["worldview", "认识世界的原则"],
  ["judgement", "判断事情的原则"],
  ["relationships", "与人相处的原则"],
  ["self_growth", "自我成长的原则"],
  ["design_creation", "设计与创造的原则"],
];

const masteryOptions = Object.entries(masteryLabels) as Array<[MasteryLevel, string]>;

const experimentStatuses: Array<[ExperimentStatus, string]> = [
  ["not_started", "未开始"],
  ["in_progress", "进行中"],
  ["completed", "已完成"],
  ["abandoned", "已放弃"],
];

export default function Home() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<AppData>(emptyData);
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [selectedWeek, setSelectedWeek] = useState(getWeekRange(todayKey()));
  const [authMode, setAuthMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkinDraft, setCheckinDraft] = useState<UpsertCheckinInput>(defaultCheckin(todayKey()));
  const [cardDraft, setCardDraft] = useState<UpsertKnowledgeCardInput>(makeEmptyCardDraft(todayKey()));
  const [cardFilters, setCardFilters] = useState({ book: "all", mastery: "all", keyword: "" });
  const [reviewCardId, setReviewCardId] = useState("");
  const [recallAnswer, setRecallAnswer] = useState("");
  const [applicationAnswer, setApplicationAnswer] = useState("");
  const [reviewResult, setReviewResult] = useState<ReviewResult>("remembered");
  const [experimentDraft, setExperimentDraft] = useState<UpsertExperimentInput>(makeEmptyExperimentDraft());
  const [principleDraft, setPrincipleDraft] = useState<UpsertPrincipleInput>(makeEmptyPrincipleDraft());
  const [baseSearch, setBaseSearch] = useState("");
  const [weeklyDraft, setWeeklyDraft] = useState<UpsertWeeklyReflectionInput>(makeEmptyWeeklyDraft(selectedWeek));

  const mode = getAppMode();
  const plan = useMemo(() => buildReadingPlan(), []);
  const today = todayKey();
  const todayPlan = getPlanForDate(today);
  const todayBook = getBook(todayPlan.book_id);
  const todayCheckin = getCheckinForDate(data, today);
  const stats = getStats(data, today);
  const dueCards = data.knowledgeCards.filter((card) => card.next_review_date <= today);
  const yesterday = getOffsetDate(today, -1);
  const yesterdayCheckin = getCheckinForDate(data, yesterday);
  const yesterdayCards = getCardsForDate(data, yesterday);
  const yesterdayQuestion = yesterdayCheckin ? pickQuestion(yesterdayCheckin.book_id) : "";

  useEffect(() => {
    getCurrentUser()
      .then(async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          setData(await loadData(currentUser));
        }
      })
      .catch((error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const existing = getCheckinForDate(data, selectedDate);
    setCheckinDraft(existing ?? defaultCheckin(selectedDate));
  }, [data, selectedDate]);

  useEffect(() => {
    if (dueCards.length > 0 && !reviewCardId) {
      setReviewCardId(dueCards[0].id);
    }
  }, [dueCards, reviewCardId]);

  useEffect(() => {
    const existing = data.weeklyReflections.find((item) => item.week_start_date === selectedWeek.start);
    setWeeklyDraft(existing ?? makeEmptyWeeklyDraft(selectedWeek));
  }, [data.weeklyReflections, selectedWeek]);

  async function refresh(nextUser = user) {
    if (!nextUser) return;
    setData(await loadData(nextUser));
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      const nextUser = authMode === "signIn" ? await signIn(email, password) : await signUp(email, password);
      setUser(nextUser);
      setData(await loadData(nextUser));
      setMessage(nextUser.isMock ? "已进入本地演示模式。配置 Supabase 后会切换到云端同步。" : "登录成功。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "登录失败。");
    }
  }

  async function handleSignOut() {
    await signOut();
    setUser(null);
    setData(emptyData);
  }

  async function handleSaveCheckin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setMessage("");

    try {
      const existing = getCheckinForDate(data, checkinDraft.date);
      const saved = await saveCheckin(user, { ...checkinDraft, id: existing?.id });
      const alreadyHasCard = data.knowledgeCards.some((card) => card.source_checkin_id === saved.id);

      if (saved.create_knowledge_card && !alreadyHasCard && saved.core_idea.trim()) {
        await saveKnowledgeCard(user, buildCardFromCheckin(saved));
      }

      if (saved.daily_principle.trim()) {
        await savePrinciple(user, {
          content: saved.daily_principle,
          category: inferPrincipleCategory(saved.book_id),
          source_book_id: saved.book_id,
          source_checkin_id: saved.id,
          source_knowledge_card_id: null,
          source_application_experiment_id: null,
          life_example: saved.life_example,
        });
      }

      await refresh();
      setMessage("每日打卡已保存，并同步到当前数据源。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存失败。");
    }
  }

  async function handleSaveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    await saveKnowledgeCard(user, cardDraft);
    setCardDraft(makeEmptyCardDraft(selectedDate));
    await refresh();
    setMessage("知识卡片已保存。");
  }

  async function handleDeleteCard(id: string) {
    if (!user) return;
    await deleteKnowledgeCard(user, id);
    await refresh();
  }

  async function handleCompleteReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const card = data.knowledgeCards.find((item) => item.id === reviewCardId);
    if (!card) return;
    await completeReview(user, card, reviewResult, recallAnswer, applicationAnswer, today);
    setRecallAnswer("");
    setApplicationAnswer("");
    setReviewCardId("");
    await refresh();
    setMessage("复习记录已保存，下次复习日期已更新。");
  }

  async function handleSaveExperiment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    await saveExperiment(user, experimentDraft);
    setExperimentDraft(makeEmptyExperimentDraft());
    await refresh();
    setMessage("应用实验已保存。");
  }

  async function handleSavePrinciple(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    await savePrinciple(user, principleDraft);
    setPrincipleDraft(makeEmptyPrincipleDraft());
    await refresh();
    setMessage("个人原则已保存。");
  }

  async function handleDeletePrinciple(id: string) {
    if (!user) return;
    await deletePrinciple(user, id);
    await refresh();
  }

  async function handleSaveWeekly(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    await saveWeeklyReflection(user, weeklyDraft);
    await refresh();
    setMessage("周复盘已保存。");
  }

  function downloadText(filename: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center p-6 text-ink">正在准备阅读系统...</main>;
  }

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <section className="panel w-full max-w-lg p-6">
          <p className="eyebrow">Reading Growth System</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">阅读思维成长系统</h1>
          <p className="mt-3 leading-7 text-muted">
            登录后进入云端同步版本。当前未配置 Supabase 时，会进入本地 mock 演示模式，方便先体验功能结构。
          </p>
          <form className="mt-6 grid gap-4" onSubmit={handleAuth}>
            <label className="field">
              邮箱
              <input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="field">
              密码
              <input
                className="input"
                type="password"
                value={password}
                minLength={6}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <button className="primary-button" type="submit">
              {authMode === "signIn" ? "登录" : "注册"}
            </button>
          </form>
          <button
            className="mt-4 text-sm font-bold text-garden"
            type="button"
            onClick={() => setAuthMode(authMode === "signIn" ? "signUp" : "signIn")}
          >
            {authMode === "signIn" ? "没有账号？切换到注册" : "已有账号？切换到登录"}
          </button>
          {message && <p className="mt-4 rounded-lg bg-mist p-3 text-sm text-ink">{message}</p>}
        </section>
      </main>
    );
  }

  const activeCard = data.knowledgeCards.find((card) => card.id === reviewCardId) ?? dueCards[0];
  const filteredCards = data.knowledgeCards.filter((card) => {
    const keyword = cardFilters.keyword.trim().toLowerCase();
    const matchesBook = cardFilters.book === "all" || card.book_id === cardFilters.book;
    const matchesMastery = cardFilters.mastery === "all" || card.mastery_level === cardFilters.mastery;
    const matchesKeyword =
      !keyword ||
      `${card.concept_title} ${card.my_explanation} ${card.application_scenarios}`
        .toLowerCase()
        .includes(keyword);
    return matchesBook && matchesMastery && matchesKeyword;
  });

  const weeklyCheckins = data.checkins.filter(
    (item) => item.date >= selectedWeek.start && item.date <= selectedWeek.end,
  );

  return (
    <main className="min-h-screen p-4 text-ink md:p-6">
      <div className="mx-auto grid max-w-[1500px] gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="panel h-fit p-4 lg:sticky lg:top-6">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-xl bg-ink text-sm font-black text-white">RG</div>
            <div>
              <h1 className="text-lg font-black">阅读思维成长系统</h1>
              <p className="text-xs text-muted">2026.6.16 - 2026.8.30</p>
            </div>
          </div>

          <nav className="mt-5 grid gap-2">
            {views.map((view) => (
              <button
                className={`rounded-lg border px-3 py-2 text-left transition ${
                  activeView === view.key
                    ? "border-garden/40 bg-garden/10 text-ink"
                    : "border-transparent hover:border-black/10 hover:bg-white/70"
                }`}
                key={view.key}
                type="button"
                onClick={() => setActiveView(view.key)}
              >
                <span className="block text-sm font-bold">{view.label}</span>
                <span className="text-xs text-muted">{view.hint}</span>
              </button>
            ))}
          </nav>

          <div className="mt-5 rounded-xl border border-black/10 bg-white/70 p-3 text-sm">
            <p className="font-bold">{user.email}</p>
            <p className="mt-1 text-muted">
              当前数据源：{mode === "supabase" && !user.isMock ? "Supabase 云端同步" : "Mock 本地演示"}
            </p>
            <button className="ghost-button mt-3 w-full" type="button" onClick={handleSignOut}>
              退出
            </button>
          </div>
        </aside>

        <section className="min-w-0">
          <header className="panel mb-4 flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
            <div>
              <p className="eyebrow">Personal Knowledge Dashboard</p>
              <h2 className="mt-2 text-2xl font-black md:text-3xl">把阅读转化为记忆、应用和原则</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="ghost-button"
                type="button"
                onClick={() => downloadText("reading-growth-export.md", exportMarkdown(data), "text/markdown;charset=utf-8")}
              >
                导出 Markdown
              </button>
              <button
                className="ghost-button"
                type="button"
                onClick={() => downloadText("reading-growth-checkins.csv", exportCsv(data), "text/csv;charset=utf-8")}
              >
                导出 CSV
              </button>
            </div>
          </header>

          {message && <div className="mb-4 rounded-xl border border-garden/20 bg-garden/10 p-3 text-sm text-ink">{message}</div>}

          {activeView === "dashboard" && (
            <DashboardView
              stats={stats}
              today={today}
              todayBook={todayBook.title}
              todayTask={todayPlan.task}
              todayDone={Boolean(todayCheckin)}
              dueCards={dueCards.length}
              onStart={() => {
                setSelectedDate(today);
                setActiveView("checkin");
              }}
              yesterdayCheckin={yesterdayCheckin}
              yesterdayCards={yesterdayCards.length}
              yesterdayQuestion={yesterdayQuestion}
            />
          )}

          {activeView === "plan" && (
            <PlanView
              plan={plan}
              data={data}
              selectedWeek={selectedWeek}
              onWeekChange={setSelectedWeek}
              onOpenDate={(date) => {
                setSelectedDate(date);
                setActiveView("checkin");
              }}
            />
          )}

          {activeView === "checkin" && (
            <CheckinView
              draft={checkinDraft}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              onDraftChange={setCheckinDraft}
              onSubmit={handleSaveCheckin}
            />
          )}

          {activeView === "review" && (
            <ReviewView
              dueCards={dueCards}
              activeCard={activeCard}
              reviewCardId={reviewCardId}
              setReviewCardId={setReviewCardId}
              recallAnswer={recallAnswer}
              setRecallAnswer={setRecallAnswer}
              applicationAnswer={applicationAnswer}
              setApplicationAnswer={setApplicationAnswer}
              reviewResult={reviewResult}
              setReviewResult={setReviewResult}
              onSubmit={handleCompleteReview}
              yesterdayCheckin={yesterdayCheckin}
              yesterdayCards={yesterdayCards.length}
              yesterdayQuestion={yesterdayQuestion}
            />
          )}

          {activeView === "cards" && (
            <CardsView
              cards={filteredCards}
              filters={cardFilters}
              setFilters={setCardFilters}
              draft={cardDraft}
              setDraft={setCardDraft}
              onSubmit={handleSaveCard}
              onEdit={setCardDraft}
              onDelete={handleDeleteCard}
            />
          )}

          {activeView === "lab" && (
            <LabView
              cards={data.knowledgeCards}
              experiments={data.applicationExperiments}
              draft={experimentDraft}
              setDraft={setExperimentDraft}
              onSubmit={handleSaveExperiment}
              onUpdate={async (experiment) => {
                if (!user) return;
                await saveExperiment(user, experiment);
                await refresh();
              }}
            />
          )}

          {activeView === "base" && (
            <KnowledgeBaseView data={data} search={baseSearch} setSearch={setBaseSearch} />
          )}

          {activeView === "principles" && (
            <PrinciplesView
              principles={data.principles}
              draft={principleDraft}
              setDraft={setPrincipleDraft}
              onSubmit={handleSavePrinciple}
              onEdit={setPrincipleDraft}
              onDelete={handleDeletePrinciple}
            />
          )}

          {activeView === "weekly" && (
            <WeeklyView
              selectedWeek={selectedWeek}
              setSelectedWeek={setSelectedWeek}
              weeklyCheckins={weeklyCheckins}
              stats={stats}
              draft={weeklyDraft}
              setDraft={setWeeklyDraft}
              onSubmit={handleSaveWeekly}
            />
          )}
        </section>
      </div>
    </main>
  );
}

function DashboardView({
  stats,
  today,
  todayBook,
  todayTask,
  todayDone,
  dueCards,
  onStart,
  yesterdayCheckin,
  yesterdayCards,
  yesterdayQuestion,
}: {
  stats: ReturnType<typeof getStats>;
  today: string;
  todayBook: string;
  todayTask: string;
  todayDone: boolean;
  dueCards: number;
  onStart: () => void;
  yesterdayCheckin: AppData["checkins"][number] | undefined;
  yesterdayCards: number;
  yesterdayQuestion: string;
}) {
  const stage = stageMeta[getPlanForDate(today).stage];
  const metrics = [
    ["今日待复习", `${dueCards} 张`],
    ["本周阅读天数", `${stats.weekReadingDays} 天`],
    ["本周阅读时长", `${stats.weekMinutes} 分钟`],
    ["总阅读时长", `${stats.totalMinutes} 分钟`],
    ["连续打卡", `${stats.streakDays} 天`],
    ["本周新增卡片", `${stats.weekCards} 张`],
    ["本周完成实验", `${stats.weekExperiments} 个`],
    ["个人原则", `${stats.principlesCount} 条`],
  ];

  return (
    <div className="grid gap-4">
      <section className="panel grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <p className="eyebrow">{formatCnDate(today)}｜{stage.title}</p>
          <h3 className="mt-3 text-3xl font-black">{todayBook}</h3>
          <p className="mt-3 leading-7 text-muted">{todayTask}</p>
          <button className="primary-button mt-5" type="button" onClick={onStart}>
            {todayDone ? "查看 / 修改今日记录" : "开始今日打卡"}
          </button>
        </div>
        <div className="rounded-xl border border-black/10 bg-white/80 p-4">
          <p className="eyebrow">阶段目标</p>
          <p className="mt-2 text-lg font-bold">{stage.goal}</p>
          <div className="mt-4">
            <Progress label="当前阶段进度" value={stats.currentStageProgress} />
            <Progress label="总体阅读进度" value={stats.totalProgress} />
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div className="metric-card" key={label}>
            <p className="text-sm text-muted">{label}</p>
            <strong className="mt-2 block text-2xl">{value}</strong>
          </div>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="eyebrow">Reading Heatmap</p>
              <h3 className="text-xl font-black">阅读日历热力图</h3>
            </div>
            <span className="text-sm text-muted">颜色越深，阅读时长越多</span>
          </div>
          <div className="grid grid-cols-11 gap-2 sm:grid-cols-[repeat(22,minmax(0,1fr))]">
            {stats.heatmap.map((day) => (
              <span
                className={`aspect-square rounded-md border border-black/5 ${heatClass(day.level)}`}
                key={day.date}
                title={`${day.date}：${day.minutes} 分钟`}
              />
            ))}
          </div>
        </div>

        <div className="panel p-5">
          <p className="eyebrow">前日复盘</p>
          {yesterdayCheckin ? (
            <div className="mt-3 space-y-3 text-sm leading-6">
              <p>昨天读了：《{getBook(yesterdayCheckin.book_id).title}》</p>
              <p>核心观点：{yesterdayCheckin.core_idea || "尚未填写"}</p>
              <p>生成知识卡片：{yesterdayCards} 张</p>
              <p>跨学科思考题：{yesterdayQuestion}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-6 text-muted">昨天还没有阅读记录，可以补打卡。</p>
          )}
        </div>
      </section>

      <section className="panel p-5">
        <p className="eyebrow">Book Progress</p>
        <h3 className="mt-1 text-xl font-black">每本书完成进度</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {stats.bookProgress.map((item) => (
            <Progress key={item.book.id} label={`《${item.book.title}》 ${item.completed}/${item.total} 天`} value={item.percent} />
          ))}
        </div>
      </section>
    </div>
  );
}

function PlanView({
  plan,
  data,
  selectedWeek,
  onWeekChange,
  onOpenDate,
}: {
  plan: ReturnType<typeof buildReadingPlan>;
  data: AppData;
  selectedWeek: { start: string; end: string };
  onWeekChange: (week: { start: string; end: string }) => void;
  onOpenDate: (date: string) => void;
}) {
  const weekItems = plan.filter((item) => item.date >= selectedWeek.start && item.date <= selectedWeek.end);
  const checkinDates = new Set(data.checkins.map((item) => item.date));
  const cardDates = new Set(data.knowledgeCards.map((item) => item.created_at.slice(0, 10)));
  const weekOptions = getWeekOptions();

  return (
    <div className="grid gap-4">
      <section className="panel flex flex-col justify-between gap-3 p-5 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Reading Plan</p>
          <h3 className="text-2xl font-black">完整阅读计划</h3>
        </div>
        <select
          className="input md:w-72"
          value={`${selectedWeek.start}|${selectedWeek.end}`}
          onChange={(event) => {
            const [start, end] = event.target.value.split("|");
            onWeekChange({ start, end });
          }}
        >
          {weekOptions.map((week) => (
            <option value={`${week.start}|${week.end}`} key={week.start}>
              {week.label}
            </option>
          ))}
        </select>
      </section>

      <section className="grid gap-3">
        {weekItems.map((item) => {
          const book = getBook(item.book_id);
          const done = checkinDates.has(item.date);
          const hasCard = cardDates.has(item.date);
          const isToday = item.date === todayKey();
          return (
            <button
              className={`panel grid gap-3 p-4 text-left transition hover:border-garden/40 md:grid-cols-[130px_1fr_220px] ${
                isToday ? "ring-2 ring-garden/30" : ""
              }`}
              key={item.id}
              type="button"
              onClick={() => onOpenDate(item.date)}
            >
              <div>
                <p className="text-sm font-black">{formatCnDate(item.date)}</p>
                <p className="text-xs text-muted">{getWeekday(item.date)}</p>
              </div>
              <div>
                <p className="font-bold">《{book.title}》</p>
                <p className="mt-1 text-sm leading-6 text-muted">{item.task}</p>
              </div>
              <div className="flex flex-wrap items-start gap-2 text-xs font-bold">
                <span className={`rounded-full px-2 py-1 ${done ? "bg-garden/15 text-garden" : "bg-mist text-muted"}`}>
                  {done ? "已完成" : "未打卡"}
                </span>
                <span className={`rounded-full px-2 py-1 ${hasCard ? "bg-clay/15 text-clay" : "bg-mist text-muted"}`}>
                  {hasCard ? "有知识卡片" : "未生成卡片"}
                </span>
                {isToday && <span className="rounded-full bg-ink px-2 py-1 text-white">今天</span>}
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}

function CheckinView({
  draft,
  selectedDate,
  onDateChange,
  onDraftChange,
  onSubmit,
}: {
  draft: UpsertCheckinInput;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onDraftChange: (draft: UpsertCheckinInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const book = getBook(draft.book_id);

  function update<K extends keyof UpsertCheckinInput>(key: K, value: UpsertCheckinInput[K]) {
    onDraftChange({ ...draft, [key]: value });
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <section className="panel flex flex-col justify-between gap-3 p-5 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Daily Check-in</p>
          <h3 className="text-2xl font-black">把阅读转化为解释、例子、应用和原则</h3>
        </div>
        <input
          className="input md:w-48"
          type="date"
          min={PLAN_START}
          max={PLAN_END}
          value={selectedDate}
          onChange={(event) => onDateChange(event.target.value)}
        />
      </section>

      <section className="panel grid gap-4 p-5 lg:grid-cols-3">
        <label className="field">
          阅读书籍
          <select className="input" value={draft.book_id} onChange={(event) => update("book_id", event.target.value)}>
            {books.map((item) => (
              <option value={item.id} key={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          阅读时长（分钟）
          <input
            className="input"
            type="number"
            min={0}
            value={draft.reading_minutes}
            onChange={(event) => update("reading_minutes", Number(event.target.value))}
          />
        </label>
        <label className="field">
          心情状态
          <select className="input" value={draft.mood} onChange={(event) => update("mood", event.target.value as UpsertCheckinInput["mood"])}>
            {moodOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="panel grid gap-4 p-5">
        <div className="rounded-xl bg-mist p-4">
          <p className="font-bold">今日推荐：《{book.title}》</p>
          <p className="mt-1 text-sm leading-6 text-muted">{getPlanForDate(draft.date).task}</p>
        </div>
        <label className="field">
          阅读章节 / 页数 / 进度
          <input className="input" value={draft.reading_progress} onChange={(event) => update("reading_progress", event.target.value)} />
        </label>
        <div className="grid gap-4 lg:grid-cols-2">
          <TextArea label="今天读到的核心观点" value={draft.core_idea} onChange={(value) => update("core_idea", value)} />
          <TextArea label="不看书时，我如何用自己的话解释这个观点" value={draft.my_explanation} onChange={(value) => update("my_explanation", value)} />
          <TextArea label="今天获得的新知识" value={draft.new_knowledge} onChange={(value) => update("new_knowledge", value)} />
          <TextArea label="我的阅读感悟" value={draft.reflection} onChange={(value) => update("reflection", value)} />
          <TextArea label="这个观点解决了什么问题" value={draft.problem_it_solves} onChange={(value) => update("problem_it_solves", value)} />
          <TextArea label="这个观点可能有什么局限" value={draft.limitation} onChange={(value) => update("limitation", value)} />
          <TextArea label="生活例子" value={draft.life_example} onChange={(value) => update("life_example", value)} />
          <TextArea label="设计 / AI / 学习 / 人际关系应用" value={draft.design_ai_learning_application} onChange={(value) => update("design_ai_learning_application", value)} />
          <TextArea label="跨学科连接" value={draft.interdisciplinary_connection} onChange={(value) => update("interdisciplinary_connection", value)} />
          <TextArea label="今天产生的一个问题" value={draft.question} onChange={(value) => update("question", value)} />
          <TextArea label="今天可以尝试的一个小行动" value={draft.small_action} onChange={(value) => update("small_action", value)} />
          <TextArea label="今天可以沉淀成的一条个人原则" value={draft.daily_principle} onChange={(value) => update("daily_principle", value)} />
        </div>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={draft.create_knowledge_card}
              onChange={(event) => update("create_knowledge_card", event.target.checked)}
            />
            生成知识卡片
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={draft.add_to_review_plan}
              onChange={(event) => update("add_to_review_plan", event.target.checked)}
            />
            加入复习计划
          </label>
        </div>
        <button className="primary-button w-full md:w-fit" type="submit">
          保存并同步今日打卡
        </button>
      </section>
    </form>
  );
}

function ReviewView({
  dueCards,
  activeCard,
  reviewCardId,
  setReviewCardId,
  recallAnswer,
  setRecallAnswer,
  applicationAnswer,
  setApplicationAnswer,
  reviewResult,
  setReviewResult,
  onSubmit,
  yesterdayCheckin,
  yesterdayCards,
  yesterdayQuestion,
}: {
  dueCards: KnowledgeCard[];
  activeCard: KnowledgeCard | undefined;
  reviewCardId: string;
  setReviewCardId: (id: string) => void;
  recallAnswer: string;
  setRecallAnswer: (value: string) => void;
  applicationAnswer: string;
  setApplicationAnswer: (value: string) => void;
  reviewResult: ReviewResult;
  setReviewResult: (value: ReviewResult) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  yesterdayCheckin: AppData["checkins"][number] | undefined;
  yesterdayCards: number;
  yesterdayQuestion: string;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <form className="panel grid gap-4 p-5" onSubmit={onSubmit}>
        <div>
          <p className="eyebrow">Review Center</p>
          <h3 className="mt-1 text-2xl font-black">主动回忆，而不是重新读一遍</h3>
        </div>

        {dueCards.length === 0 ? (
          <div className="rounded-xl bg-mist p-4 text-muted">今天没有到期复习的知识卡片。</div>
        ) : (
          <>
            <label className="field">
              今日复习卡片
              <select className="input" value={reviewCardId || activeCard?.id || ""} onChange={(event) => setReviewCardId(event.target.value)}>
                {dueCards.map((card) => (
                  <option value={card.id} key={card.id}>
                    {card.concept_title}｜《{getBook(card.book_id).title}》
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-xl border border-black/10 bg-white/80 p-4">
              <p className="font-black">{activeCard?.concept_title}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
                <li>请不看笔记，用自己的话解释这个概念。</li>
                <li>请举一个生活例子。</li>
                <li>这个概念可以解释你最近遇到的什么问题？</li>
                <li>它可以如何应用到设计、AI、学习或人际关系中？</li>
                <li>它有没有局限？</li>
              </ul>
            </div>
            <TextArea label="我的主动回忆答案" value={recallAnswer} onChange={setRecallAnswer} />
            <TextArea label="应用或例子答案" value={applicationAnswer} onChange={setApplicationAnswer} />
            <div className="rounded-xl bg-mist p-4">
              <p className="text-sm font-bold">原知识卡片内容（填写答案后对照）</p>
              <p className="mt-2 text-sm leading-6 text-muted">{activeCard?.my_explanation}</p>
              <p className="mt-2 text-sm leading-6 text-muted">应用：{activeCard?.application_scenarios}</p>
            </div>
            <label className="field">
              本次复习效果
              <select className="input" value={reviewResult} onChange={(event) => setReviewResult(event.target.value as ReviewResult)}>
                {Object.entries(reviewResultLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary-button w-full md:w-fit" type="submit">
              完成复习并更新下次日期
            </button>
          </>
        )}
      </form>

      <section className="panel p-5">
        <p className="eyebrow">前日复盘</p>
        {yesterdayCheckin ? (
          <div className="mt-3 space-y-3 text-sm leading-6">
            <p>昨天读了：《{getBook(yesterdayCheckin.book_id).title}》</p>
            <p>核心观点：{yesterdayCheckin.core_idea || "尚未填写"}</p>
            <p>知识卡片：{yesterdayCards} 张</p>
            <p>今日迁移题：{yesterdayQuestion}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-muted">昨天还没有阅读记录，可以补打卡。</p>
        )}
      </section>
    </div>
  );
}

function CardsView({
  cards,
  filters,
  setFilters,
  draft,
  setDraft,
  onSubmit,
  onEdit,
  onDelete,
}: {
  cards: KnowledgeCard[];
  filters: { book: string; mastery: string; keyword: string };
  setFilters: (filters: { book: string; mastery: string; keyword: string }) => void;
  draft: UpsertKnowledgeCardInput;
  setDraft: (draft: UpsertKnowledgeCardInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onEdit: (draft: UpsertKnowledgeCardInput) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
      <form className="panel grid gap-4 p-5" onSubmit={onSubmit}>
        <div>
          <p className="eyebrow">Knowledge Cards</p>
          <h3 className="text-2xl font-black">新建 / 编辑知识卡片</h3>
        </div>
        <label className="field">
          知识点名称
          <input className="input" value={draft.concept_title} onChange={(event) => setDraft({ ...draft, concept_title: event.target.value })} required />
        </label>
        <label className="field">
          来源书籍
          <select className="input" value={draft.book_id} onChange={(event) => setDraft({ ...draft, book_id: event.target.value })}>
            {books.map((book) => (
              <option value={book.id} key={book.id}>
                {book.title}
              </option>
            ))}
          </select>
        </label>
        <TextArea label="书中的原始观点" value={draft.original_idea} onChange={(value) => setDraft({ ...draft, original_idea: value })} />
        <TextArea label="我自己的解释" value={draft.my_explanation} onChange={(value) => setDraft({ ...draft, my_explanation: value })} />
        <TextArea label="解决的问题与局限" value={`${draft.problem_it_solves}\n${draft.limitation}`} onChange={(value) => {
          const [problem = "", ...rest] = value.split("\n");
          setDraft({ ...draft, problem_it_solves: problem, limitation: rest.join("\n") });
        }} />
        <TextArea label="生活例子 / 反例" value={`${draft.life_example}\n${draft.counter_example}`} onChange={(value) => {
          const [life = "", ...rest] = value.split("\n");
          setDraft({ ...draft, life_example: life, counter_example: rest.join("\n") });
        }} />
        <TextArea label="应用场景" value={draft.application_scenarios} onChange={(value) => setDraft({ ...draft, application_scenarios: value })} />
        <label className="field">
          掌握程度
          <select
            className="input"
            value={draft.mastery_level}
            onChange={(event) => setDraft({ ...draft, mastery_level: event.target.value as MasteryLevel })}
          >
            {masteryOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          下次复习日期
          <input className="input" type="date" value={draft.next_review_date} onChange={(event) => setDraft({ ...draft, next_review_date: event.target.value })} />
        </label>
        <button className="primary-button" type="submit">
          保存知识卡片
        </button>
      </form>

      <section className="panel p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <input className="input" placeholder="搜索关键词" value={filters.keyword} onChange={(event) => setFilters({ ...filters, keyword: event.target.value })} />
          <select className="input" value={filters.book} onChange={(event) => setFilters({ ...filters, book: event.target.value })}>
            <option value="all">全部书籍</option>
            {books.map((book) => (
              <option value={book.id} key={book.id}>
                {book.title}
              </option>
            ))}
          </select>
          <select className="input" value={filters.mastery} onChange={(event) => setFilters({ ...filters, mastery: event.target.value })}>
            <option value="all">全部掌握程度</option>
            {masteryOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-4 grid gap-3">
          {cards.length === 0 && <EmptyState text="暂无知识卡片。可以从每日打卡自动生成，也可以手动新建。" />}
          {cards.map((card) => (
            <article className="rounded-xl border border-black/10 bg-white/80 p-4" key={card.id}>
              <div className="flex flex-col justify-between gap-3 md:flex-row">
                <div>
                  <h4 className="font-black">{card.concept_title}</h4>
                  <p className="mt-1 text-sm text-muted">《{getBook(card.book_id).title}》｜{masteryLabels[card.mastery_level]}｜复习 {card.review_count} 次</p>
                </div>
                <div className="flex gap-2">
                  <button className="ghost-button" type="button" onClick={() => onEdit(card)}>
                    编辑
                  </button>
                  <button className="danger-button" type="button" onClick={() => onDelete(card.id)}>
                    删除
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-muted">{card.my_explanation}</p>
              <p className="mt-2 text-sm leading-6 text-muted">应用：{card.application_scenarios}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function LabView({
  cards,
  experiments,
  draft,
  setDraft,
  onSubmit,
  onUpdate,
}: {
  cards: KnowledgeCard[];
  experiments: AppData["applicationExperiments"];
  draft: UpsertExperimentInput;
  setDraft: (draft: UpsertExperimentInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpdate: (experiment: UpsertExperimentInput) => void;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
      <form className="panel grid gap-4 p-5" onSubmit={onSubmit}>
        <p className="eyebrow">Application Lab</p>
        <h3 className="-mt-3 text-2xl font-black">把知识变成现实任务</h3>
        <label className="field">
          实验标题
          <input className="input" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required />
        </label>
        <label className="field">
          关联知识卡片
          <select
            className="input"
            value={draft.knowledge_card_id ?? ""}
            onChange={(event) => {
              const card = cards.find((item) => item.id === event.target.value);
              setDraft({ ...draft, knowledge_card_id: event.target.value || null, book_id: card?.book_id ?? draft.book_id });
            }}
          >
            <option value="">不关联</option>
            {cards.map((card) => (
              <option value={card.id} key={card.id}>
                {card.concept_title}
              </option>
            ))}
          </select>
        </label>
        <TextArea label="具体任务描述" value={draft.description} onChange={(value) => setDraft({ ...draft, description: value })} />
        <TextArea label="应用场景" value={draft.related_scene} onChange={(value) => setDraft({ ...draft, related_scene: value })} />
        <label className="field">
          预计完成日期
          <input className="input" type="date" value={draft.due_date} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} />
        </label>
        <button className="primary-button" type="submit">
          保存应用实验
        </button>
      </form>

      <section className="panel grid gap-3 p-5">
        {experiments.length === 0 && <EmptyState text="还没有应用实验。可以从知识卡片出发，为今天设计一个小行动。" />}
        {experiments.map((experiment) => (
          <article className="rounded-xl border border-black/10 bg-white/80 p-4" key={experiment.id}>
            <div className="flex flex-col justify-between gap-3 md:flex-row">
              <div>
                <h4 className="font-black">{experiment.title}</h4>
                <p className="mt-1 text-sm text-muted">截止：{experiment.due_date || "未设置"}</p>
              </div>
              <select
                className="input md:w-36"
                value={experiment.status}
                onChange={(event) => onUpdate({ ...experiment, status: event.target.value as ExperimentStatus })}
              >
                {experimentStatuses.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">{experiment.description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function KnowledgeBaseView({ data, search, setSearch }: { data: AppData; search: string; setSearch: (value: string) => void }) {
  const keyword = search.trim().toLowerCase();
  const entries = [
    ...data.checkins.map((item) => ({
      type: "每日打卡",
      title: `${item.date}《${getBook(item.book_id).title}》`,
      body: `${item.core_idea} ${item.new_knowledge} ${item.interdisciplinary_connection}`,
    })),
    ...data.knowledgeCards.map((item) => ({
      type: "知识卡片",
      title: item.concept_title,
      body: `${item.my_explanation} ${item.application_scenarios} ${item.related_disciplines.join("、")}`,
    })),
    ...data.applicationExperiments.map((item) => ({
      type: "应用实验",
      title: item.title,
      body: `${item.description} ${item.result_reflection}`,
    })),
    ...data.principles.map((item) => ({
      type: "个人原则",
      title: item.content,
      body: item.life_example,
    })),
  ].filter((item) => !keyword || `${item.title} ${item.body}`.toLowerCase().includes(keyword));

  return (
    <section className="panel p-5">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Knowledge Base</p>
          <h3 className="text-2xl font-black">个人知识花园</h3>
        </div>
        <input className="input md:w-80" placeholder="搜索知识、应用、原则" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <div className="mt-4 grid gap-3">
        {entries.length === 0 && <EmptyState text="暂无匹配内容。" />}
        {entries.map((entry, index) => (
          <article className="rounded-xl border border-black/10 bg-white/80 p-4" key={`${entry.type}-${index}`}>
            <span className="rounded-full bg-mist px-2 py-1 text-xs font-bold text-muted">{entry.type}</span>
            <h4 className="mt-3 font-black">{entry.title}</h4>
            <p className="mt-2 text-sm leading-6 text-muted">{entry.body || "暂无正文"}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function PrinciplesView({
  principles,
  draft,
  setDraft,
  onSubmit,
  onEdit,
  onDelete,
}: {
  principles: AppData["principles"];
  draft: UpsertPrincipleInput;
  setDraft: (draft: UpsertPrincipleInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onEdit: (draft: UpsertPrincipleInput) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
      <form className="panel grid gap-4 p-5" onSubmit={onSubmit}>
        <p className="eyebrow">Principles</p>
        <h3 className="-mt-3 text-2xl font-black">沉淀长期原则</h3>
        <TextArea label="原则内容" value={draft.content} onChange={(value) => setDraft({ ...draft, content: value })} />
        <label className="field">
          分类
          <select className="input" value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as PrincipleCategory })}>
            {principleCategories.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <TextArea label="真实生活例子" value={draft.life_example} onChange={(value) => setDraft({ ...draft, life_example: value })} />
        <button className="primary-button" type="submit">
          保存原则
        </button>
      </form>

      <section className="grid gap-4">
        {principleCategories.map(([category, label]) => {
          const group = principles.filter((item) => item.category === category);
          return (
            <div className="panel p-5" key={category}>
              <h4 className="font-black">{label}</h4>
              <div className="mt-3 grid gap-3">
                {group.length === 0 && <p className="text-sm text-muted">还没有原则。</p>}
                {group.map((principle) => (
                  <article className="rounded-xl border border-black/10 bg-white/80 p-4" key={principle.id}>
                    <p className="font-bold leading-7">{principle.content}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{principle.life_example}</p>
                    <div className="mt-3 flex gap-2">
                      <button className="ghost-button" type="button" onClick={() => onEdit(principle)}>
                        编辑
                      </button>
                      <button className="danger-button" type="button" onClick={() => onDelete(principle.id)}>
                        删除
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function WeeklyView({
  selectedWeek,
  setSelectedWeek,
  weeklyCheckins,
  stats,
  draft,
  setDraft,
  onSubmit,
}: {
  selectedWeek: { start: string; end: string };
  setSelectedWeek: (week: { start: string; end: string }) => void;
  weeklyCheckins: AppData["checkins"];
  stats: ReturnType<typeof getStats>;
  draft: UpsertWeeklyReflectionInput;
  setDraft: (draft: UpsertWeeklyReflectionInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const weekOptions = getWeekOptions();
  const minutes = weeklyCheckins.reduce((total, item) => total + item.reading_minutes, 0);

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <section className="panel flex flex-col justify-between gap-3 p-5 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Weekly Reflection</p>
          <h3 className="text-2xl font-black">每周复盘报告</h3>
        </div>
        <select
          className="input md:w-72"
          value={`${selectedWeek.start}|${selectedWeek.end}`}
          onChange={(event) => {
            const [start, end] = event.target.value.split("|");
            setSelectedWeek({ start, end });
          }}
        >
          {weekOptions.map((week) => (
            <option value={`${week.start}|${week.end}`} key={week.start}>
              {week.label}
            </option>
          ))}
        </select>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <Metric label="本周阅读天数" value={`${new Set(weeklyCheckins.map((item) => item.date)).size} 天`} />
        <Metric label="本周阅读时长" value={`${minutes} 分钟`} />
        <Metric label="总体进度" value={`${stats.totalProgress}%`} />
      </section>

      <section className="panel grid gap-4 p-5 lg:grid-cols-2">
        <TextArea label="本周最重要的 3 个知识点" value={draft.top_knowledge_points} onChange={(value) => setDraft({ ...draft, top_knowledge_points: value })} />
        <TextArea label="本周最有启发的跨学科连接" value={draft.best_interdisciplinary_connection} onChange={(value) => setDraft({ ...draft, best_interdisciplinary_connection: value })} />
        <TextArea label="本周沉淀的个人原则" value={draft.new_principles} onChange={(value) => setDraft({ ...draft, new_principles: value })} />
        <TextArea label="本周最想继续思考的问题" value={draft.main_question} onChange={(value) => setDraft({ ...draft, main_question: value })} />
        <TextArea label="下周要继续验证的一个想法 / 阅读重点" value={draft.next_week_focus} onChange={(value) => setDraft({ ...draft, next_week_focus: value })} />
        <div className="flex items-end">
          <button className="primary-button w-full" type="submit">
            保存周复盘
          </button>
        </div>
      </section>
    </form>
  );
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      {label}
      <textarea className="textarea" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Progress({ label, value }: { label: string; value: number }) {
  return (
    <div className="mb-3">
      <div className="mb-1 flex justify-between gap-3 text-sm">
        <span className="font-bold">{label}</span>
        <span className="text-muted">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-garden" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <p className="text-sm text-muted">{label}</p>
      <strong className="mt-2 block text-2xl">{value}</strong>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-black/15 bg-white/60 p-4 text-sm leading-6 text-muted">{text}</div>;
}

function makeEmptyCardDraft(date: string): UpsertKnowledgeCardInput {
  const plan = getPlanForDate(date);
  return {
    book_id: plan.book_id,
    source_checkin_id: null,
    concept_title: "",
    original_idea: "",
    my_explanation: "",
    problem_it_solves: "",
    limitation: "",
    life_example: "",
    counter_example: "",
    application_scenarios: "",
    design_ai_learning_connection: "",
    related_disciplines: [getBook(plan.book_id).category],
    related_principle_id: null,
    mastery_level: "first_contact",
    next_review_date: date,
  };
}

function makeEmptyExperimentDraft(): UpsertExperimentInput {
  return {
    knowledge_card_id: null,
    book_id: null,
    title: "",
    description: "",
    related_scene: "",
    due_date: todayKey(),
    status: "not_started",
    result_reflection: "",
    converted_to_principle: false,
  };
}

function makeEmptyPrincipleDraft(): UpsertPrincipleInput {
  return {
    content: "",
    category: "worldview",
    source_book_id: null,
    source_checkin_id: null,
    source_knowledge_card_id: null,
    source_application_experiment_id: null,
    life_example: "",
  };
}

function makeEmptyWeeklyDraft(week: { start: string; end: string }): UpsertWeeklyReflectionInput {
  return {
    week_start_date: week.start,
    week_end_date: week.end,
    reading_days: 0,
    total_reading_minutes: 0,
    new_knowledge_cards_count: 0,
    reviewed_cards_count: 0,
    completed_experiments_count: 0,
    top_knowledge_points: "",
    best_interdisciplinary_connection: "",
    new_principles: "",
    main_question: "",
    next_week_focus: "",
  };
}

function inferPrincipleCategory(bookId: string): PrincipleCategory {
  const stage = getBook(bookId).stage;
  if (stage === "world") return "judgement";
  if (stage === "society") return "relationships";
  return bookId === "designing-design" ? "design_creation" : "self_growth";
}

function getOffsetDate(date: string, offset: number) {
  const cursor = new Date(`${date}T00:00:00`);
  cursor.setDate(cursor.getDate() + offset);
  return cursor.toISOString().slice(0, 10);
}

function getWeekday(date: string) {
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][new Date(`${date}T00:00:00`).getDay()];
}

function heatClass(level: number) {
  return [
    "bg-white",
    "bg-garden/15",
    "bg-garden/30",
    "bg-garden/55",
    "bg-garden/85",
  ][level];
}
