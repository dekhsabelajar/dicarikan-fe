import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layout } from './components/Layout';
import { apiFetch } from './lib/api';
import { AuthPage } from './pages/AuthPage';
import { BatchExplorerPage } from './pages/BatchExplorerPage';
import { DashboardPage } from './pages/DashboardPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { SessionExplorerPage } from './pages/SessionExplorerPage';
import { TemplatesPage } from './pages/TemplatesPage';
import type { User } from './types/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

function AppRoutes() {
  const qc = useQueryClient();

  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: async () => {
      const res = await apiFetch<{ user: User }>('/api/auth/me');
      return res.data.user;
    },
    retry: false
  });

  if (meQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat aplikasi...
      </div>
    );
  }

  const user = meQuery.data ?? null;

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <AuthPage
              mode="login"
              onAuthenticated={(u) => qc.setQueryData(['auth-me'], u)}
            />
          )
        }
      />
      <Route
        path="/register"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <AuthPage
              mode="register"
              onAuthenticated={(u) => qc.setQueryData(['auth-me'], u)}
            />
          )
        }
      />

      {user ? (
        <Route
          element={
            <Layout
              user={user}
              onLoggedOut={() => {
                qc.setQueryData(['auth-me'], null);
                qc.clear();
              }}
            />
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/sessions/:sessionId" element={<SessionExplorerPage />} />
          <Route path="/batches/:batchId" element={<BatchExplorerPage user={user} />} />
          <Route path="/batches/:batchId/leads/:leadId" element={<LeadDetailPage user={user} />} />
          <Route path="/settings/templates" element={<TemplatesPage user={user} />} />
          <Route path="/profile" element={<ProfilePage user={user} />} />
        </Route>
      ) : (
        <Route path="*" element={<Navigate to="/login" replace />} />
      )}
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
