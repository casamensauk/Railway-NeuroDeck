import { Link } from 'react-router-dom';
import { ThemeSelector } from '@med-effects/ui';
import { useLogout } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { ArrowLeft, LogOut } from 'lucide-react';

export default function Settings() {
  const { data: user } = useAuth();
  const { data: profile } = useProfile();
  const logout = useLogout();

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border px-4 py-3 flex items-center gap-3">
        <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <span className="text-sm font-medium text-foreground">Settings</span>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {/* Account */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-sm font-medium text-foreground mb-3">Account</h2>
          <p className="text-sm text-muted-foreground mb-4">{user?.email}</p>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            {logout.isPending ? 'Signing out...' : 'Sign out'}
          </button>
        </div>

        {/* Theme */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-sm font-medium text-foreground mb-4">Appearance</h2>
          <ThemeSelector />
        </div>
      </div>
    </div>
  );
}
