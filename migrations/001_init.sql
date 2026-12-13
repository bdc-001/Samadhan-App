create table if not exists users (
  id text primary key,
  viewer_sub text unique not null,
  display_name text not null default '',
  email text not null default '',
  language text not null default 'en',
  autonomy_mode text not null default 'assisted',
  notifications integer not null default 1,
  outreach_stopped integer not null default 0,
  created_at text not null
);

create table if not exists connections (
  id text primary key,
  user_id text not null,
  provider text not null,
  status text not null,
  scopes text not null default '',
  credentials text,
  account_label text not null default '',
  created_at text not null
);

create table if not exists organisations (
  id text primary key,
  name text not null,
  organisation_type text not null,
  primary_channel text not null,
  secondary_channel text not null,
  external_channel text not null,
  required_evidence text not null,
  response_sla text not null
);

create table if not exists organisation_contacts (
  id text primary key,
  organisation_id text not null,
  role text not null,
  channel text not null,
  address text not null,
  source_url text not null,
  verified_on text not null,
  categories text not null
);

create table if not exists policies (
  id text primary key,
  organisation_id text not null,
  title text not null,
  summary text not null,
  source_url text not null
);

create table if not exists cases (
  id text primary key,
  user_id text not null,
  case_ref text not null,
  category text not null,
  organisation text not null,
  organisation_id text,
  transaction_id text not null,
  issue text not null,
  currency text not null default 'INR',
  original_amount numeric not null default 0,
  potential_recovery numeric not null default 0,
  confirmed_recovery numeric not null default 0,
  status text not null,
  eligibility text not null default 'unknown',
  autonomy_mode text not null default 'assisted',
  escalation_level integer not null default 1,
  current_objective text not null default '',
  next_action text,
  next_action_label text,
  next_action_at text,
  priority integer not null default 0,
  receipt_status text not null default 'unknown',
  paused integer not null default 0,
  created_at text not null,
  updated_at text not null
);

create table if not exists transactions (
  id text primary key,
  case_id text not null,
  user_id text not null,
  reference text not null,
  amount numeric not null,
  occurred_on text,
  description text not null default ''
);

create table if not exists evidence (
  id text primary key,
  case_id text not null,
  user_id text not null,
  field text not null,
  value text not null,
  currency text,
  source_type text not null,
  source_message_id text not null,
  verification_status text not null,
  created_at text not null
);

create table if not exists case_events (
  id text primary key,
  case_id text not null,
  user_id text not null,
  title text not null,
  detail text not null,
  actor text not null,
  created_at text not null
);

create table if not exists recovery_plans (
  id text primary key,
  case_id text not null,
  user_id text not null,
  version integer not null,
  objective text not null,
  escalation_level integer not null,
  steps text not null,
  created_at text not null
);

create table if not exists action_queue (
  id text primary key,
  case_id text not null,
  user_id text not null,
  action text not null,
  status text not null,
  run_at text not null,
  idempotency_key text not null,
  created_at text not null
);

create table if not exists communications (
  id text primary key,
  case_id text not null,
  user_id text not null,
  direction text not null,
  channel text not null,
  recipient text not null,
  subject text not null,
  body text not null,
  thread_ref text,
  idempotency_key text,
  status text not null,
  created_at text not null
);

create table if not exists human_requests (
  id text primary key,
  case_id text not null,
  user_id text not null,
  request_type text not null,
  question text not null,
  input_type text not null,
  options text not null,
  blocking integer not null default 1,
  reason text not null,
  resume_workflow text not null,
  status text not null,
  response text,
  created_at text not null
);

create table if not exists permissions (
  id text primary key,
  case_id text not null,
  user_id text not null,
  mandate text not null,
  status text not null,
  created_at text not null
);

create table if not exists recoveries (
  id text primary key,
  case_id text not null,
  user_id text not null,
  amount numeric not null,
  kind text not null,
  confirmed_by text not null,
  created_at text not null
);

create table if not exists agent_runs (
  id text primary key,
  case_id text,
  user_id text not null,
  agent text not null,
  status text not null,
  output text not null,
  created_at text not null
);

create table if not exists audit_logs (
  id text primary key,
  user_id text not null,
  action text not null,
  detail text not null,
  created_at text not null
);

create table if not exists mailbox_messages (
  id text primary key,
  user_id text not null,
  message_id text not null,
  thread_id text not null,
  folder text not null,
  sender text not null,
  recipient text not null,
  subject text not null,
  body text not null,
  sent_at text not null
);

create table if not exists app_secrets (
  name text primary key,
  value text not null
);

create unique index if not exists communications_idempotency on communications (user_id, idempotency_key);
create unique index if not exists cases_user_ref on cases (user_id, case_ref);
create index if not exists cases_user_idx on cases (user_id);
create index if not exists events_user_idx on case_events (user_id);
