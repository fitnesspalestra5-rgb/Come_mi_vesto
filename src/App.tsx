import { useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { AuthScreen } from '@/pages/AuthScreen';
import { RouterProvider } from '@/lib/router';
import { AppShell } from '@/components/AppShell';
import { Spinner } from '@/components/ui';

function Gate() {
  const { loading, enterApp } = useAuth();
  const [entered, setEntered] = useState(false);
  const [entering, setEntering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEnter = async () => {
    setEntering(true);
    setError(null);
    const result = await enterApp();
    if (result.error) {
      setError(result.error);
    } else {
      setEntered(true);
    }
    setEntering(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-warm">
        <Spinner label="Caricamento…" />
      </div>
    );
  }
  if (!entered) return <AuthScreen onEnter={handleEnter} busy={entering} error={error} />;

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
