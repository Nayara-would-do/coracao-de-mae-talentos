# Coração de Mãe · Talentos

Sistema de gestão de currículos e talentos da Agência Coração de Mãe.
Vite + React + TypeScript + Tailwind. Banco: Supabase. Deploy: Vercel.

## Rodar no computador

```bash
npm install
npm run dev
```

Abre em http://localhost:5173. No login, use os botões de "Demonstração".

## Áreas

- **Agência (/admin)**: visão geral, inscrições (aprovar/recusar), banco de talentos com filtros (inclusive por qualquer pergunta do formulário), ficha da profissional (notas internas, tags, avaliação, selo, referências, documentos, ocultar perfil), vagas com processo seletivo e envio de perfis à família, famílias (atendimento pelo WhatsApp), contratações com check-ins de 7/30/90 dias e reposição, editor de formulário, configurações e auditoria.
- **Profissional (/cadastro e /profissional)**: cadastro por etapas montado a partir do formulário, rascunho automático, área com status, disponibilidade, vagas, perfil e documentos.
- **Família (/familia)**: perfis enviados pela agência para a vaga dela (sem contato nem dados internos), ver perfil e foto, favoritar, recusar, escolher e falar com a agência pelo WhatsApp.

## Dois modos

- **Real (Supabase):** quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` existem. Login, cadastro com conta, fotos e documentos no armazenamento privado (`src/services/remote.ts`).
- **Demonstração:** sem as variáveis (ou no link de prévia). Dados de exemplo salvos no navegador.

As telas só falam com `src/services/index.ts`.

## Banco (Supabase)

As migrações em `supabase/migrations` (0001 a 0004) já foram aplicadas no projeto "Gestão de curriculos Suelen".

Acessos (ninguém escolhe o próprio papel):
- e-mail na tabela `agency_emails` → agência (Configurações > Equipe);
- e-mail cadastrado numa família → família (entra em "Primeiro acesso");
- qualquer outro → profissional (pelo /cadastro).

Mantenha **Confirm email** ligado no Supabase Auth. Em Authentication > URL Configuration, o Site URL e as Redirect URLs precisam apontar para o domínio da Vercel.

## Variáveis de ambiente (Vercel e .env.local)

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Nunca coloque a chave `service_role` no front nem no repositório.

## Publicar

`npm run build` gera a pasta `dist`. A Vercel detecta o Vite sozinha; o `vercel.json` já cuida das rotas.
`npm run build:preview` gera a versão de prévia com rotas por `#` (usada no link de prévia).
