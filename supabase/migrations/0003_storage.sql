-- Bucket privado para documentos e fotos das profissionais.
-- Os arquivos ficam em: documentos/<id da profissional>/<arquivo>
insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false)
on conflict (id) do nothing;

create policy "documentos: agência" on storage.objects for all
  using (bucket_id = 'documentos' and public.is_agency())
  with check (bucket_id = 'documentos' and public.is_agency());

create policy "documentos: profissional lê os próprios" on storage.objects for select
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = public.my_professional_id()::text);

create policy "documentos: profissional envia os próprios" on storage.objects for insert
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = public.my_professional_id()::text);

-- Fotos de perfil: documentos/… não serve, porque a família precisa ver a foto de quem foi enviado a ela.
-- Arquivos em: fotos/<id da profissional>/perfil.jpg
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false)
on conflict (id) do nothing;

create policy "fotos: agência" on storage.objects for all
  using (bucket_id = 'fotos' and public.is_agency())
  with check (bucket_id = 'fotos' and public.is_agency());

create policy "fotos: profissional gerencia a própria" on storage.objects for all
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.my_professional_id()::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.my_professional_id()::text);

create policy "fotos: família vê quem foi enviada a ela" on storage.objects for select
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] in (
    select c.professional_id::text from public.job_candidates c
    join public.jobs j on j.id = c.job_id
    where c.snapshot is not null and c.stage <> 'Descartada' and j.family_id = public.my_family_id()));
