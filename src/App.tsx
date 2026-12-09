import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell } from '@/components/AdminShell';
import { ToastProvider, useToast } from '@/components/ui';
import { Loading } from '@/components/Loading';
import { onRemoteError, useSession, useStatus } from '@/services';
import { ResetPassword } from '@/pages/ResetPassword';
import { Convite } from '@/pages/Convite';
import type { Role } from '@/types';
import { Landing } from '@/pages/Landing';
import { Login } from '@/pages/Login';
import { Overview } from '@/pages/admin/Overview';
import { Applications } from '@/pages/admin/Applications';
import { Talents } from '@/pages/admin/Talents';
import { ProfessionalDetail } from '@/pages/admin/ProfessionalDetail';
import { Jobs } from '@/pages/admin/Jobs';
import { JobDetail } from '@/pages/admin/JobDetail';
import { Families } from '@/pages/admin/Families';
import { Placements } from '@/pages/admin/Placements';
import { FormBuilder } from '@/pages/admin/FormBuilder';
import { SettingsPage } from '@/pages/admin/Settings';
import { Audit } from '@/pages/admin/Audit';
import { Signup } from '@/pages/profissional/Signup';
import { ProfessionalPortal } from '@/pages/profissional/Portal';
import { FamilyPortal } from '@/pages/familia/Portal';

// Na prévia publicada usamos rotas com # (funciona em qualquer hospedagem). Na Vercel, rotas normais.
const Router = import.meta.env.MODE === 'preview' ? HashRouter : BrowserRouter;

const home: Record<Role, string> = { agency: '/admin', professional: '/profissional', family: '/familia' };

function Protected({ role, children }: { role: Role; children: ReactNode }) {
  const session = useSession();
  const status = useStatus();
  if (!status.ready) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  if (session.role !== role) return <Navigate to={home[session.role]} replace />;
  if (role === 'professional' && !session.userId) return <Navigate to="/cadastro" replace />;
  return <>{children}</>;
}

/** Mostra como aviso qualquer erro ao salvar no banco */
function RemoteErrors() {
  const toast = useToast();
  useEffect(() => onRemoteError((msg) => toast(`Não foi possível salvar: ${msg}`, 'warning')), [toast]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <RemoteErrors />
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Signup />} />
          <Route path="/redefinir-senha" element={<ResetPassword />} />
          <Route path="/convite/:token" element={<Convite />} />
          <Route path="/admin" element={<Protected role="agency"><AdminShell /></Protected>}>
            <Route index element={<Overview />} />
            <Route path="inscricoes" element={<Applications />} />
            <Route path="profissionais" element={<Talents />} />
            <Route path="profissionais/:id" element={<ProfessionalDetail />} />
            <Route path="vagas" element={<Jobs />} />
            <Route path="vagas/:id" element={<JobDetail />} />
            <Route path="familias" element={<Families />} />
            <Route path="contratacoes" element={<Placements />} />
            <Route path="formulario" element={<FormBuilder />} />
            <Route path="configuracoes" element={<SettingsPage />} />
            <Route path="auditoria" element={<Audit />} />
          </Route>
          <Route path="/profissional/*" element={<Protected role="professional"><ProfessionalPortal /></Protected>} />
          <Route path="/familia/*" element={<Protected role="family"><FamilyPortal /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}
