import { AuthProvider } from '@/lib/auth';
import { RouterProvider } from '@/lib/router';
import { AppShell } from '@/components/AppShell';
import { LoginPage } from '@/components/LoginPage';
import { Spinner } from '@/components/ui';
import { useAuth } from '@/lib/auth';

function Gate() {
  const { session, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="min-h-screen bg-gradient-warm flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!session) return <LoginPage />;

  return (
    <RouterProvider>
      <AppShell />
    </RouterProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

export default App;
