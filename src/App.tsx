import { AuthProvider } from '@/lib/auth';
import { RouterProvider } from '@/lib/router';
import { AppShell } from '@/components/AppShell';

function Gate() {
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
