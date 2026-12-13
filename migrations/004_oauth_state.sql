create table if not exists oauth_states (
  state text primary key,
  user_id text not null,
  expires_at text not null,
  used integer not null default 0,
  created_at text not null
);

create index if not exists oauth_states_user_idx on oauth_states (user_id);

delete from app_secrets where name = 'token_key';
