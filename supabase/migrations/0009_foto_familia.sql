-- Foto de perfil da família (opcional). Fica em fotos/familias/<id da família>/...
alter table public.families add column photo_path text;

-- A família pode atualizar a própria ficha, mas só a foto muda; o resto continua com a agência
create policy "fam: atualizar a própria foto" on public.families for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.guard_family_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_agency() then
    new.user_id := old.user_id; new.name := old.name; new.contact_name := old.contact_name;
    new.email := old.email; new.phone := old.phone; new.neighborhood := old.neighborhood; new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger families_guard before update on public.families
  for each row execute function public.guard_family_update();

create policy "fotos: família gerencia a própria" on storage.objects for all
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'familias' and (storage.foldername(name))[2] = public.my_family_id()::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'familias' and (storage.foldername(name))[2] = public.my_family_id()::text);

-- Orientação da foto no cadastro da profissional
update public.form_sections set description = 'Seus dados de contato e documentos ficam só com a agência. Na foto de perfil, use uma foto de rosto com blusa branca e fundo branco.'
where id = 'sec_basicos';
