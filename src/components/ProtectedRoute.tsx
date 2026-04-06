import { useAuth } from '@/hooks/useAuth';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { data: user, isLoading, error } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (!isLoading && (error || !user) && !redirecting) {
      setRedirecting(true);
      const fetchConfigAndRedirect = async () => {
        try {
          const res = await fetch('/api/portal-pass-config');
          const config = await res.json();
          const redirectUri = `${window.location.origin}/auth/callback`;
          const authUrl = `${config.hub_url}/pp/authorize?client_id=${encodeURIComponent(config.client_id)}&redirect_uri=${encodeURIComponent(redirectUri)}`;
          window.location.href = authUrl;
        } catch (err) {
          console.error('Failed to fetch Portal Pass config:', err);
          setRedirecting(false);
        }
      };
      fetchConfigAndRedirect();
    }
  }, [isLoading, user, error, redirecting]);

  if (isLoading || !user || redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" data-testid="protected-loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
