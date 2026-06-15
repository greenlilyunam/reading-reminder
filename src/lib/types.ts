export type StageKey = "world" | "society" | "self";

export type MasteryLevel =
  | "first_contact"
  | "basic_understanding"
  | "can_explain"
  | "can_apply"
  | "internalized";

export type ReviewResult = "forgot" | "vague" | "remembered" | "clear" | "applied";

export type ExperimentStatus = "not_started" | "in_progress" | "completed" | "abandoned";

export type PrincipleCategory =
  | "worldview"
  | "judgement"
  | "relationships"
  | "self_growth"
  | "design_creation";

export type Mood = "calm" | "focused" | "tired" | "confused" | "inspired";

export type Book = {
  id: string;
  title: string;
  author: string;
  category: string;
  stage: StageKey;
  description: string;
  start_date: string;
  end_date: string;
  total_days: number;
};

export type ReadingPlanItem = {
  id: string;
  date: string;
  book_id: string;
  stage: StageKey;
  task: string;
  is_completed: boolean;
};

export type Checkin = {
  id: string;
  user_id: string;
  date: string;
  book_id: string;
  reading_minutes: number;
  reading_progress: string;
  core_idea: string;
  my_explanation: string;
  new_knowledge: string;
  reflection: string;
  problem_it_solves: string;
  limitation: string;
  life_example: string;
  design_ai_learning_application: string;
  interdisciplinary_connection: string;
  question: string;
  small_action: string;
  daily_principle: string;
  mood: Mood;
  create_knowledge_card: boolean;
  add_to_review_plan: boolean;
  created_at: string;
  updated_at: string;
};

export type KnowledgeCard = {
  id: string;
  user_id: string;
  book_id: string;
  source_checkin_id: string | null;
  concept_title: string;
  original_idea: string;
  my_explanation: string;
  problem_it_solves: string;
  limitation: string;
  life_example: string;
  counter_example: string;
  application_scenarios: string;
  design_ai_learning_connection: string;
  related_disciplines: string[];
  related_principle_id: string | null;
  mastery_level: MasteryLevel;
  review_count: number;
  next_review_date: string;
  created_at: string;
  updated_at: string;
};

export type ReviewLog = {
  id: string;
  user_id: string;
  knowledge_card_id: string;
  review_date: string;
  recall_answer: string;
  application_answer: string;
  review_result: ReviewResult;
  next_review_date: string;
  created_at: string;
};

export type ApplicationExperiment = {
  id: string;
  user_id: string;
  knowledge_card_id: string | null;
  book_id: string | null;
  title: string;
  description: string;
  related_scene: string;
  due_date: string;
  status: ExperimentStatus;
  result_reflection: string;
  converted_to_principle: boolean;
  created_at: string;
  updated_at: string;
};

export type Principle = {
  id: string;
  user_id: string;
  content: string;
  category: PrincipleCategory;
  source_book_id: string | null;
  source_checkin_id: string | null;
  source_knowledge_card_id: string | null;
  source_application_experiment_id: string | null;
  life_example: string;
  created_at: string;
  updated_at: string;
};

export type WeeklyReflection = {
  id: string;
  user_id: string;
  week_start_date: string;
  week_end_date: string;
  reading_days: number;
  total_reading_minutes: number;
  new_knowledge_cards_count: number;
  reviewed_cards_count: number;
  completed_experiments_count: number;
  top_knowledge_points: string;
  best_interdisciplinary_connection: string;
  new_principles: string;
  main_question: string;
  next_week_focus: string;
  created_at: string;
  updated_at: string;
};

export type AppData = {
  checkins: Checkin[];
  knowledgeCards: KnowledgeCard[];
  reviewLogs: ReviewLog[];
  applicationExperiments: ApplicationExperiment[];
  principles: Principle[];
  weeklyReflections: WeeklyReflection[];
};

export type AuthUser = {
  id: string;
  email: string;
  isMock: boolean;
};

export type AppMode = "supabase" | "mock";

export type UpsertCheckinInput = Omit<Checkin, "id" | "user_id" | "created_at" | "updated_at"> &
  Partial<Pick<Checkin, "id">>;

export type UpsertKnowledgeCardInput = Omit<
  KnowledgeCard,
  "id" | "user_id" | "review_count" | "created_at" | "updated_at"
> &
  Partial<Pick<KnowledgeCard, "id" | "review_count">>;

export type UpsertExperimentInput = Omit<
  ApplicationExperiment,
  "id" | "user_id" | "created_at" | "updated_at"
> &
  Partial<Pick<ApplicationExperiment, "id">>;

export type UpsertPrincipleInput = Omit<Principle, "id" | "user_id" | "created_at" | "updated_at"> &
  Partial<Pick<Principle, "id">>;

export type UpsertWeeklyReflectionInput = Omit<
  WeeklyReflection,
  "id" | "user_id" | "created_at" | "updated_at"
> &
  Partial<Pick<WeeklyReflection, "id">>;
