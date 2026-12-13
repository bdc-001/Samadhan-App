create table if not exists escalation_dossiers (
  id text primary key,
  case_id text not null,
  user_id text not null,
  version integer not null,
  status text not null,
  channel text not null,
  summary text not null,
  body text not null,
  created_at text not null
);

create index if not exists dossiers_case_idx on escalation_dossiers (case_id, user_id);
