create table if not exists public.sow_templates (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    file_data text not null,
    is_active boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Turn on RLS
alter table public.sow_templates enable row level security;

-- Policies
create policy "Enable read access for all users"
    on public.sow_templates for select
    using (true);

create policy "Enable insert for all users"
    on public.sow_templates for insert
    with check (true);

create policy "Enable update for all users"
    on public.sow_templates for update
    using (true)
    with check (true);

create policy "Enable delete for all users"
    on public.sow_templates for delete
    using (true);

-- Function to ensure only one active template at a time
create or replace function public.ensure_single_active_sow_template()
returns trigger as $$
begin
    if NEW.is_active = true then
        update public.sow_templates
        set is_active = false
        where id <> NEW.id;
    end if;
    return NEW;
end;
$$ language plpgsql;

create trigger ensure_single_active_sow_template_trigger
before insert or update on public.sow_templates
for each row
execute function public.ensure_single_active_sow_template();
