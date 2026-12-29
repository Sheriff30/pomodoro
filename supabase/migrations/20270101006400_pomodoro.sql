-- Pomodoro: tasks, the time given to them, and rooms where several people share one clock.
create schema if not exists pomodoro;
grant usage on schema pomodoro to anon, authenticated;

create table pomodoro.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  pomodoro smallint not null default 25 check (pomodoro between 1 and 90),
  short smallint not null default 5 check (short between 1 and 90),
  long smallint not null default 15 check (long between 1 and 90),
  font text not null default 'sans' check (font in ('sans', 'serif', 'mono')),
  color text not null default 'red' check (color in ('red', 'cyan', 'purple')),
  auto boolean not null default false,
  sound boolean not null default true
);
create table pomodoro.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  estimate smallint not null default 1 check (estimate between 1 and 12),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index tasks_user on pomodoro.tasks (user_id, created_at);
-- A finished pomodoro. The moment it ended is its key: two tabs may both report it, and it is kept once.
create table pomodoro.sessions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ended_at timestamptz not null,
  minutes smallint not null check (minutes between 1 and 90),
  task_id uuid references pomodoro.tasks on delete set null,
  primary key (user_id, ended_at)
);
create index sessions_task on pomodoro.sessions (task_id);
alter table pomodoro.settings enable row level security;
alter table pomodoro.tasks enable row level security;
alter table pomodoro.sessions enable row level security;
create policy "own settings" on pomodoro.settings to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own tasks" on pomodoro.tasks to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own sessions" on pomodoro.sessions for select to authenticated using (user_id = (select auth.uid()));
-- For a task of one's own, and not from the future.
create policy "log own sessions" on pomodoro.sessions for insert to authenticated with check (
  user_id = (select auth.uid()) and ended_at < now() + interval '5 minutes'
  and (task_id is null or exists (select 1 from pomodoro.tasks t where t.id = task_id and t.user_id = (select auth.uid())))
);
grant select, update (pomodoro, short, long, font, color, auto, sound) on pomodoro.settings to authenticated;
grant select, delete, insert (id, title, estimate), update (title, estimate, done_at) on pomodoro.tasks to authenticated;
grant select, insert (ended_at, minutes, task_id) on pomodoro.sessions to authenticated;

-- ------------------------------------------------------------------ rooms
-- Nobody reads these tables: `visit_room` answers whoever knows the code, and nothing lists the codes.
create table pomodoro.rooms (
  code text primary key,
  owner uuid not null references auth.users on delete cascade,
  phase text not null default 'pomodoro' check (phase in ('pomodoro', 'short', 'long')),
  total_ms int not null check (total_ms between 60000 and 5400000),
  left_ms int not null check (left_ms between 0 and total_ms),
  ends_at timestamptz,
  rounds smallint not null default 0 check (rounds between 0 and 99),
  pomodoro smallint not null check (pomodoro between 1 and 90),
  short smallint not null check (short between 1 and 90),
  long smallint not null check (long between 1 and 90),
  version int not null default 1,
  used_at timestamptz not null default now()
);
create index rooms_owner on pomodoro.rooms (owner);
create table pomodoro.room_people (
  code text not null references pomodoro.rooms on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  doing text not null default '' check (char_length(doing) <= 120),
  came_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  primary key (code, user_id)
);
create index room_people_user on pomodoro.room_people (user_id);
alter table pomodoro.rooms enable row level security;
alter table pomodoro.room_people enable row level security;
create policy "leave a room" on pomodoro.room_people for delete to authenticated using (user_id = (select auth.uid()));
create policy "see oneself" on pomodoro.room_people for select to authenticated using (user_id = (select auth.uid()));
grant select, delete on pomodoro.room_people to authenticated;

create function pomodoro.open_room(p_pomodoro int, p_short int, p_long int) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  -- No 0 and O, no 1, I and L: a code is read out loud.
  v_letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  delete from pomodoro.rooms where used_at < now() - interval '2 days';
  if (select count(*) from pomodoro.rooms where owner = v_user) >= 10 then raise exception 'too many rooms' using errcode = 'P0001'; end if;
  loop
    v_code := (select string_agg(substr(v_letters, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 31, 1), '') from generate_series(1, 6));
    begin
      insert into pomodoro.rooms (code, owner, total_ms, left_ms, pomodoro, short, long) values (v_code, v_user, p_pomodoro * 60000, p_pomodoro * 60000, p_pomodoro, p_short, p_long);
      return v_code;
    exception when unique_violation then null;
    end;
  end loop;
end $$;

-- "Still here", and how the room is. Whoever hasn't said so for half a minute has gone.
create function pomodoro.visit_room(p_code text, p_name text, p_doing text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_room pomodoro.rooms;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  update pomodoro.rooms set used_at = now() where code = p_code returning * into v_room;
  if not found then return null; end if;
  delete from pomodoro.room_people where code = p_code and seen_at < now() - interval '30 seconds' and user_id <> v_user;
  if (select count(*) from pomodoro.room_people where code = p_code and user_id <> v_user) >= 50 then raise exception 'full' using errcode = 'P0001'; end if;
  insert into pomodoro.room_people (code, user_id, name, doing) values (p_code, v_user, left(btrim(p_name), 30), left(p_doing, 120))
  on conflict (code, user_id) do update set name = excluded.name, doing = excluded.doing, seen_at = now();
  return jsonb_build_object(
    'phase', v_room.phase, 'total', v_room.total_ms, 'left', v_room.left_ms,
    'ends_at', round(extract(epoch from v_room.ends_at) * 1000), 'rounds', v_room.rounds,
    'pomodoro', v_room.pomodoro, 'short', v_room.short, 'long', v_room.long, 'version', v_room.version,
    'now', round(extract(epoch from clock_timestamp()) * 1000),
    'people', (select jsonb_agg(jsonb_build_object('name', p.name, 'doing', p.doing, 'is_me', p.user_id = v_user) order by p.came_at, p.user_id) from pomodoro.room_people p where p.code = p_code)
  );
end $$;

-- Starts, stops or changes the room's clock. Only from the state they saw: of two at once, the first is heard.
create function pomodoro.move_room(p_code text, p_version int, p_phase text, p_total int, p_left int, p_runs boolean, p_rounds int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from pomodoro.room_people where code = p_code and user_id = (select auth.uid())) then raise exception 'not in the room' using errcode = '42501'; end if;
  update pomodoro.rooms set phase = p_phase, total_ms = p_total, left_ms = p_left, rounds = p_rounds,
    ends_at = case when p_runs then clock_timestamp() + p_left * interval '1 millisecond' end, version = version + 1
  where code = p_code and version = p_version;
end $$;

-- ------------------------------------------------------------------ the first visit
-- A guest finds some weeks of somebody's work. Somebody with an account finds an empty page.
create function pomodoro.start(p_lang text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_ids uuid[];
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  insert into pomodoro.settings (user_id) values (v_user) on conflict do nothing;
  if not found or not (select coalesce(is_anonymous, false) from auth.users where id = v_user) then return; end if;
  with made as (
    insert into pomodoro.tasks (user_id, title, estimate, done_at, created_at)
    select v_user, case when p_lang = 'ar' then ar else en end, estimate, case when is_done then now() - interval '1 day' end, now() - interval '40 days' + n * interval '1 minute'
    from (values
      (1, 'Clean up the photo library', 'أرتّب الصور القديمة', 6, true),
      (2, 'Record the guitar parts', 'أسجّل الجيتار', 8, true),
      (3, 'Learn the first forty kanji', 'أتعلم أول أربعين كانجي', 9, true),
      (4, 'Draw the new kitchen', 'أرسم المطبخ الجديد', 5, true),
      (5, 'Outline the book', 'أحط خطة الكتاب', 7, true),
      (6, 'Move the site to the new server', 'أنقل الموقع للسيرفر الجديد', 8, true),
      (7, 'Prepare the talk', 'أجهّز العرض', 10, true),
      (8, 'Write the first chapter', 'أكتب الفصل الأول', 12, false),
      (9, 'Fix the sign-in page', 'أصلّح صفحة الدخول', 6, false),
      (10, 'Read about sleep and memory', 'أقرا عن النوم والذاكرة', 4, false),
      (11, 'Plan the kitchen shelves', 'أخطط لرفوف المطبخ', 3, false)
    ) x(n, en, ar, estimate, is_done) order by n
    returning id, created_at
  ) select array_agg(id order by created_at) into v_ids from made;
  -- Five weeks, a different number each day, mostly mornings, and a day off now and then. One task after another.
  insert into pomodoro.sessions (user_id, ended_at, minutes, task_id)
  select v_user, at, 25, v_ids[case when i <= 7 then 1 when i <= 18 then 2 when i <= 30 then 3 when i <= 37 then 4 when i <= 45 then 5 when i <= 56 then 6 when i <= 69 then 7 when i % 4 = 0 then 9 when i % 9 = 1 then 11 when i % 5 = 2 then 10 else 8 end]
  from (
    select row_number() over (order by at) as i, at from (
      select date_trunc('day', now()) - make_interval(days => ago) + case when round <= 4 then make_interval(hours => 7, mins => round * 30 + ago % 5 * 7) else make_interval(hours => 14, mins => (round - 4) * 32 + ago % 4 * 11) end as at
      from generate_series(1, 34) ago, generate_series(1, 6) round
      where round <= 1 + (ago * 5 + ago / 3) % 5 and ago % 11 <> 6
    ) day
  ) s;
end $$;
revoke execute on all functions in schema pomodoro from public;
grant execute on function pomodoro.start, pomodoro.open_room, pomodoro.visit_room, pomodoro.move_room to authenticated;
