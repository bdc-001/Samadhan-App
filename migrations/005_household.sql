alter table users add column plan_code text not null default 'demonstration';

alter table escalation_dossiers add column filing_status text not null default 'not_filed';

create table if not exists households (
  id text primary key,
  owner_user_id text not null,
  name text not null,
  created_at text not null
);

create table if not exists household_members (
  id text primary key,
  household_id text not null,
  display_name text not null,
  created_at text not null
);

create table if not exists case_shares (
  id text primary key,
  case_id text not null,
  owner_user_id text not null,
  household_id text not null,
  created_at text not null,
  unique (case_id, household_id)
);

create table if not exists app_notifications (
  id text primary key,
  user_id text not null,
  kind text not null,
  title text not null,
  body text not null,
  read_flag integer not null default 0,
  created_at text not null
);

create index if not exists app_notifications_user_idx on app_notifications (user_id, created_at);
