-- A família pode mudar a foto e o nome do responsável; o resto continua com a agência
create or replace function public.guard_family_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_agency() then
    new.user_id := old.user_id; new.name := old.name;
    new.email := old.email; new.phone := old.phone; new.neighborhood := old.neighborhood; new.created_at := old.created_at;
  end if;
  return new;
end $$;
