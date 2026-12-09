import type { Tone } from '@/components/ui';
import type { ApplicationStatus, DocumentStatus, FamilyDecision, JobStatus, PipelineStage, ProfileStage, ReferenceCheck } from '@/types';

export const stageTone: Record<ProfileStage, Tone> = {
  Triagem: 'amber', Entrevista: 'amber', 'Referências': 'amber', Validada: 'blue', 'Disponível': 'green',
  'Em processo': 'lilac', Contratada: 'pink', 'Indisponível': 'neutral', Arquivada: 'neutral',
};
export const applicationTone: Record<ApplicationStatus, Tone> = { Pendente: 'amber', Aprovada: 'green', Recusada: 'red' };
export const jobTone: Record<JobStatus, Tone> = { Rascunho: 'neutral', Aberta: 'green', Pausada: 'amber', Preenchida: 'pink', Encerrada: 'neutral' };
export const pipelineTone: Record<PipelineStage, Tone> = {
  Sugerida: 'neutral', Interessada: 'blue', Triagem: 'amber', 'Enviada à família': 'lilac', Entrevista: 'lilac',
  'Diária-teste': 'pink', Aprovada: 'green', Contratada: 'green', Descartada: 'red',
};
export const familyTone: Record<FamilyDecision, Tone> = {
  Novo: 'blue', Visualizado: 'neutral', Favorito: 'pink', 'Entrevista solicitada': 'lilac', Escolhida: 'green', Recusado: 'red',
};
export const refTone: Record<ReferenceCheck, Tone> = { pendente: 'amber', validada: 'green', 'sem resposta': 'neutral', negativa: 'red' };
export const docTone: Record<DocumentStatus, Tone> = { pendente: 'amber', enviado: 'blue', aprovado: 'green', recusado: 'red' };

/** Como a profissional vê a etapa dela numa vaga (sem expor detalhes internos) */
export const pipelineForProfessional: Record<PipelineStage, { label: string; tone: Tone }> = {
  Sugerida: { label: 'Em análise', tone: 'blue' },
  Interessada: { label: 'Interesse enviado', tone: 'blue' },
  Triagem: { label: 'Em análise', tone: 'amber' },
  'Enviada à família': { label: 'Perfil apresentado', tone: 'lilac' },
  Entrevista: { label: 'Entrevista', tone: 'lilac' },
  'Diária-teste': { label: 'Diária-teste', tone: 'pink' },
  Aprovada: { label: 'Aprovada', tone: 'green' },
  Contratada: { label: 'Contratada', tone: 'green' },
  Descartada: { label: 'Não seguiu', tone: 'neutral' },
};
