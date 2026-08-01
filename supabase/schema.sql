-- Run this in the Supabase SQL editor to create the schema for PromptGrid.

create table if not exists prompts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  image_url text not null,
  image_height integer not null default 400,
  platform text not null,
  author_id uuid references auth.users (id),
  author_handle text not null default 'anonymous',
  saves_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  prompt_id uuid not null references prompts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

create table if not exists follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  followed_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);

alter table prompts enable row level security;
alter table saves enable row level security;
alter table follows enable row level security;

create policy "Prompts are viewable by everyone"
  on prompts for select
  using (true);

create policy "Users can insert their own prompts"
  on prompts for insert
  with check (auth.uid() = author_id);

create policy "Users can update their own prompts"
  on prompts for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create policy "Users can delete their own prompts"
  on prompts for delete
  using (auth.uid() = author_id);

create policy "Users can manage their own saves"
  on saves for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Follows are viewable by everyone"
  on follows for select
  using (true);

create policy "Users can manage their own follows"
  on follows for all
  using (auth.uid() = follower_id)
  with check (auth.uid() = follower_id);

grant usage on schema public to anon, authenticated;
grant select on prompts to anon, authenticated;
grant insert, update, delete on prompts to authenticated;
grant select, insert, update, delete on saves to authenticated;
grant select on follows to anon, authenticated;
grant insert, delete on follows to authenticated;

create function sync_prompt_saves_count() returns trigger as $$
begin
  if (tg_op = 'INSERT') then
    update prompts set saves_count = saves_count + 1 where id = new.prompt_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update prompts set saves_count = saves_count - 1 where id = old.prompt_id;
    return old;
  end if;
end;
$$ language plpgsql security definer;

create trigger saves_count_insert
  after insert on saves
  for each row execute function sync_prompt_saves_count();

create trigger saves_count_delete
  after delete on saves
  for each row execute function sync_prompt_saves_count();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prompt-images', 'prompt-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "Prompt images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'prompt-images');

create policy "Authenticated users can upload prompt images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'prompt-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own prompt images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'prompt-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
