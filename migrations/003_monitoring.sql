alter table users add column if not exists demo_now text;

create unique index if not exists mailbox_user_message on mailbox_messages (user_id, message_id);
