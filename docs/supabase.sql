-- 阅读思维成长系统 Supabase 建表脚本
-- 使用方式：Supabase Dashboard -> SQL Editor -> New query -> 粘贴并运行。

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id text primary key,
  title text not null,
  author text,
  category text,
  stage text not null check (stage in ('world', 'society', 'self')),
  description text,
  start_date date not null,
  end_date date not null,
  total_days integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reading_plan (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  book_id text not null references public.books(id) on delete cascade,
  stage text not null check (stage in ('world', 'society', 'self')),
  task text not null,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (date, book_id)
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  book_id text not null references public.books(id),
  reading_minutes integer not null default 0,
  reading_progress text default '',
  core_idea text default '',
  my_explanation text default '',
  new_knowledge text default '',
  reflection text default '',
  problem_it_solves text default '',
  limitation text default '',
  life_example text default '',
  design_ai_learning_application text default '',
  interdisciplinary_connection text default '',
  question text default '',
  small_action text default '',
  daily_principle text default '',
  mood text default 'focused' check (mood in ('calm', 'focused', 'tired', 'confused', 'inspired')),
  create_knowledge_card boolean not null default true,
  add_to_review_plan boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.knowledge_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id text not null references public.books(id),
  source_checkin_id uuid references public.checkins(id) on delete set null,
  concept_title text not null,
  original_idea text default '',
  my_explanation text default '',
  problem_it_solves text default '',
  limitation text default '',
  life_example text default '',
  counter_example text default '',
  application_scenarios text default '',
  design_ai_learning_connection text default '',
  related_disciplines jsonb not null default '[]'::jsonb,
  related_principle_id uuid,
  mastery_level text not null default 'first_contact'
    check (mastery_level in ('first_contact', 'basic_understanding', 'can_explain', 'can_apply', 'internalized')),
  review_count integer not null default 0,
  next_review_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.review_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  knowledge_card_id uuid not null references public.knowledge_cards(id) on delete cascade,
  review_date date not null default current_date,
  recall_answer text default '',
  application_answer text default '',
  review_result text not null check (review_result in ('forgot', 'vague', 'remembered', 'clear', 'applied')),
  next_review_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.application_experiments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  knowledge_card_id uuid references public.knowledge_cards(id) on delete set null,
  book_id text references public.books(id),
  title text not null,
  description text default '',
  related_scene text default '',
  due_date date,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed', 'abandoned')),
  result_reflection text default '',
  converted_to_principle boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.principles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  category text not null check (category in ('worldview', 'judgement', 'relationships', 'self_growth', 'design_creation')),
  source_book_id text references public.books(id),
  source_checkin_id uuid references public.checkins(id) on delete set null,
  source_knowledge_card_id uuid references public.knowledge_cards(id) on delete set null,
  source_application_experiment_id uuid references public.application_experiments(id) on delete set null,
  life_example text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.review_questions (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.books(id) on delete cascade,
  question text not null,
  related_disciplines text[] not null default '{}',
  scene_tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, question)
);

create table if not exists public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start_date date not null,
  week_end_date date not null,
  reading_days integer not null default 0,
  total_reading_minutes integer not null default 0,
  new_knowledge_cards_count integer not null default 0,
  reviewed_cards_count integer not null default 0,
  completed_experiments_count integer not null default 0,
  top_knowledge_points text default '',
  best_interdisciplinary_connection text default '',
  new_principles text default '',
  main_question text default '',
  next_week_focus text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start_date)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at before update on public.users for each row execute function public.set_updated_at();

drop trigger if exists books_set_updated_at on public.books;
create trigger books_set_updated_at before update on public.books for each row execute function public.set_updated_at();

drop trigger if exists reading_plan_set_updated_at on public.reading_plan;
create trigger reading_plan_set_updated_at before update on public.reading_plan for each row execute function public.set_updated_at();

drop trigger if exists checkins_set_updated_at on public.checkins;
create trigger checkins_set_updated_at before update on public.checkins for each row execute function public.set_updated_at();

drop trigger if exists knowledge_cards_set_updated_at on public.knowledge_cards;
create trigger knowledge_cards_set_updated_at before update on public.knowledge_cards for each row execute function public.set_updated_at();

drop trigger if exists application_experiments_set_updated_at on public.application_experiments;
create trigger application_experiments_set_updated_at before update on public.application_experiments for each row execute function public.set_updated_at();

drop trigger if exists principles_set_updated_at on public.principles;
create trigger principles_set_updated_at before update on public.principles for each row execute function public.set_updated_at();

drop trigger if exists review_questions_set_updated_at on public.review_questions;
create trigger review_questions_set_updated_at before update on public.review_questions for each row execute function public.set_updated_at();

drop trigger if exists weekly_reflections_set_updated_at on public.weekly_reflections;
create trigger weekly_reflections_set_updated_at before update on public.weekly_reflections for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.users enable row level security;
alter table public.books enable row level security;
alter table public.reading_plan enable row level security;
alter table public.checkins enable row level security;
alter table public.knowledge_cards enable row level security;
alter table public.review_logs enable row level security;
alter table public.application_experiments enable row level security;
alter table public.principles enable row level security;
alter table public.review_questions enable row level security;
alter table public.weekly_reflections enable row level security;

create policy "users can read own profile" on public.users for select using (auth.uid() = id);
create policy "users can update own profile" on public.users for update using (auth.uid() = id);

create policy "authenticated can read books" on public.books for select to authenticated using (true);
create policy "authenticated can read reading plan" on public.reading_plan for select to authenticated using (true);
create policy "authenticated can read review questions" on public.review_questions for select to authenticated using (true);

create policy "checkins owner select" on public.checkins for select using (auth.uid() = user_id);
create policy "checkins owner insert" on public.checkins for insert with check (auth.uid() = user_id);
create policy "checkins owner update" on public.checkins for update using (auth.uid() = user_id);
create policy "checkins owner delete" on public.checkins for delete using (auth.uid() = user_id);

create policy "knowledge cards owner select" on public.knowledge_cards for select using (auth.uid() = user_id);
create policy "knowledge cards owner insert" on public.knowledge_cards for insert with check (auth.uid() = user_id);
create policy "knowledge cards owner update" on public.knowledge_cards for update using (auth.uid() = user_id);
create policy "knowledge cards owner delete" on public.knowledge_cards for delete using (auth.uid() = user_id);

create policy "review logs owner select" on public.review_logs for select using (auth.uid() = user_id);
create policy "review logs owner insert" on public.review_logs for insert with check (auth.uid() = user_id);
create policy "review logs owner update" on public.review_logs for update using (auth.uid() = user_id);
create policy "review logs owner delete" on public.review_logs for delete using (auth.uid() = user_id);

create policy "experiments owner select" on public.application_experiments for select using (auth.uid() = user_id);
create policy "experiments owner insert" on public.application_experiments for insert with check (auth.uid() = user_id);
create policy "experiments owner update" on public.application_experiments for update using (auth.uid() = user_id);
create policy "experiments owner delete" on public.application_experiments for delete using (auth.uid() = user_id);

create policy "principles owner select" on public.principles for select using (auth.uid() = user_id);
create policy "principles owner insert" on public.principles for insert with check (auth.uid() = user_id);
create policy "principles owner update" on public.principles for update using (auth.uid() = user_id);
create policy "principles owner delete" on public.principles for delete using (auth.uid() = user_id);

create policy "weekly owner select" on public.weekly_reflections for select using (auth.uid() = user_id);
create policy "weekly owner insert" on public.weekly_reflections for insert with check (auth.uid() = user_id);
create policy "weekly owner update" on public.weekly_reflections for update using (auth.uid() = user_id);
create policy "weekly owner delete" on public.weekly_reflections for delete using (auth.uid() = user_id);

insert into public.books (id, title, author, category, stage, description, start_date, end_date, total_days)
values
('facts', '事实', '汉斯・罗斯林', '数据与事实思维', 'world', '练习用数据、趋势和比例感看世界。', '2026-06-16', '2026-06-21', 6),
('systems', '系统之美', '德内拉・梅多斯', '系统与复杂问题', 'world', '理解反馈循环、系统结构和杠杆点。', '2026-06-22', '2026-06-27', 6),
('thinking-fast-slow', '思考，快与慢', '丹尼尔・卡尼曼', '心理与自我理解', 'world', '识别直觉、偏见和判断中的盲点。', '2026-06-28', '2026-07-03', 6),
('art-of-statistics', '统计学的艺术', '大卫・斯皮格哈尔特', '数据与事实思维', 'world', '用统计思维看证据、风险和不确定性。', '2026-07-04', '2026-07-10', 7),
('earthbound-china', '乡土中国', '费孝通', '社会与人际关系', 'society', '理解差序格局、礼治和中国社会结构。', '2026-07-11', '2026-07-16', 6),
('social-animal', '社会性动物', '埃利奥特・阿伦森', '社会与人际关系', 'society', '理解群体影响、态度改变和社会心理。', '2026-07-17', '2026-07-22', 6),
('sapiens', '人类简史', '尤瓦尔・赫拉利', '历史与文明', 'society', '用长时段视角理解文明、叙事和制度。', '2026-07-23', '2026-07-29', 7),
('justice', '公正：该如何做是好？', '迈克尔・桑德尔', '社会与人际关系', 'society', '练习价值判断、公共讨论和伦理推理。', '2026-07-30', '2026-08-05', 7),
('nvc', '非暴力沟通', '马歇尔・卢森堡', '沟通与边界', 'self', '把评价转成观察、感受、需要和请求。', '2026-08-06', '2026-08-11', 6),
('courage', '被讨厌的勇气', '岸见一郎、古贺史健', '心理与自我理解', 'self', '理解课题分离、边界和自我接纳。', '2026-08-12', '2026-08-17', 6),
('meaning', '活出生命的意义', '维克多・弗兰克尔', '自我成长', 'self', '从困境、选择和责任中理解意义感。', '2026-08-18', '2026-08-23', 6),
('designing-design', '设计中的设计', '原研哉', '设计与创造', 'self', '用再设计视角观察日常、信息和关系。', '2026-08-24', '2026-08-30', 7)
on conflict (id) do update set
  title = excluded.title,
  author = excluded.author,
  category = excluded.category,
  stage = excluded.stage,
  description = excluded.description,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  total_days = excluded.total_days;

insert into public.reading_plan (date, book_id, stage, task)
select
  day::date,
  b.id,
  b.stage,
  '阅读《' || b.title || '》第 ' ||
  row_number() over (partition by b.id order by day) ||
  '/' || b.total_days || ' 天：记录核心观点，并转化为解释、例子、应用和原则。'
from public.books b
cross join lateral generate_series(b.start_date, b.end_date, interval '1 day') as day
on conflict (date, book_id) do update set
  stage = excluded.stage,
  task = excluded.task;

insert into public.review_questions (book_id, question, related_disciplines, scene_tags)
values
('facts', '你最近对某个群体或行业的判断，是否来自少数个例？如果换成趋势、比例和数据，会发生什么变化？', array['数据', '社会观察'], array['生活', '学习']),
('facts', '你做作品集时，哪些判断可以用真实证据支撑，而不是只靠“我觉得”？', array['设计', '证据'], array['作品集']),
('facts', '今天看到的一条新闻或社交媒体观点，里面有没有被忽略的基准率和长期趋势？', array['数据', '媒体素养'], array['社会观察']),
('systems', '你最近遇到的焦虑或效率问题，是否不是个人不努力，而是某个反馈循环导致的？请尝试画出这个循环。', array['系统', '心理'], array['学习']),
('systems', '你做作品集时，有哪些行为是由反馈机制驱动的？这种反馈会强化还是削弱你的行动？', array['系统', '设计'], array['作品集']),
('systems', '一个产品的用户行为，可能被哪些隐藏的系统结构影响？', array['系统', '产品'], array['设计']),
('thinking-fast-slow', '今天有没有一个判断其实是系统 1 的快速直觉？如果交给系统 2 慢慢检查，会看到哪些证据？', array['心理', '判断'], array['学习']),
('thinking-fast-slow', '你在设计方案中最确信的地方，可能受到什么偏见影响？', array['心理', '设计'], array['作品集']),
('thinking-fast-slow', '当你比较自己和别人时，是不是忽略了样本差异、幸存者偏差或情境因素？', array['心理', '统计'], array['自我成长']),
('art-of-statistics', '你最近看到的一个数字，分母是什么？样本是谁？有没有遗漏不确定性？', array['统计', '证据'], array['社会观察']),
('art-of-statistics', '如果用统计思维评估作品集进度，你会记录哪些指标，而不是只凭感觉判断？', array['统计', '设计'], array['作品集']),
('art-of-statistics', '一个 AI 工具生成结果的好坏，如何通过小样本测试而不是一次体验来判断？', array['统计', 'AI'], array['AI学习']),
('earthbound-china', '你身边有没有一个差序格局的例子？它如何影响责任、边界和沟通方式？', array['社会', '人际'], array['生活']),
('earthbound-china', '在校园小组合作中，熟人关系和规则意识会如何冲突？', array['社会', '合作'], array['学习']),
('earthbound-china', '如果设计一个校园社交产品，应该如何考虑中国式关系结构？', array['社会', '设计'], array['产品']),
('social-animal', '你最近的一个选择，有没有受到从众、权威或群体气氛影响？', array['社会心理', '自我'], array['生活']),
('social-animal', '如果要设计一个学习社群，如何利用社会认同促进持续行动，而不是制造压力？', array['社会心理', '产品'], array['设计']),
('social-animal', '在人际冲突中，对方的态度是否可能被情境影响，而不是单纯由性格决定？', array['社会心理', '沟通'], array['人际']),
('sapiens', '你生活中有哪些东西是共同想象维系的，例如学校、专业、作品集、实习评价？', array['历史', '社会'], array['生活']),
('sapiens', 'AI 技术改变的不是单个工具，而是哪些协作叙事和社会分工？', array['历史', 'AI'], array['AI学习']),
('sapiens', '如果从长期历史看，今天让你焦虑的事情重要性会如何变化？', array['历史', '自我'], array['自我成长']),
('justice', '你最近做的一个选择，背后更接近功利主义、自由主义还是德性伦理？', array['伦理', '判断'], array['生活']),
('justice', '设计一个平台规则时，公平到底是平均分配、按贡献分配，还是保护弱势者？', array['伦理', '产品'], array['设计']),
('justice', '当个人自由和集体利益冲突时，你会用什么原则判断？', array['伦理', '社会'], array['人际']),
('nvc', '最近一次你想表达不满时，你是在评价对方，还是在表达自己的感受和需求？', array['沟通', '人际'], array['生活']),
('nvc', '你能否把一句“你怎么这么不负责”改写成观察、感受、需要和请求？', array['沟通', '边界'], array['人际']),
('nvc', '在小组合作中，如何用非暴力沟通降低冲突？', array['沟通', '合作'], array['学习']),
('courage', '今天有哪些烦恼其实属于别人的课题？你能否把它们还给对方？', array['心理', '边界'], array['自我成长']),
('courage', '当你害怕被评价时，你真正想保护的是什么？', array['心理', '自我'], array['作品集']),
('courage', '如果不以获得认可为目标，你今天会怎样推进作品或学习？', array['心理', '学习'], array['自我成长']),
('meaning', '你最近一个困难情境里，有没有可以主动选择的态度或责任？', array['意义', '自我'], array['生活']),
('meaning', '如果把找实习看成意义任务，而不是单纯竞争，你会如何调整行动？', array['意义', '职业'], array['作品集']),
('meaning', '今天哪一件小事让你感觉自己不是被动消耗时间，而是在回应生活？', array['意义', '生活'], array['自我成长']),
('designing-design', '你今天看到的一个普通物品，它背后隐藏了什么设计意图？', array['设计', '观察'], array['生活']),
('designing-design', '设计是否一定要创造新东西，还是也可以重新发现日常？', array['设计', '创造'], array['作品集']),
('designing-design', '你能否用再设计的角度优化一个校园生活场景？', array['设计', '社会'], array['校园'])
on conflict do nothing;
