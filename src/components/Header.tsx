import { useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

/** Up to two initials from a name, or the first letter of an email. */
function initialsOf(nameOrEmail: string): string {
  const words = nameOrEmail.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export function Header({ setSidebarOpen }: HeaderProps) {
  const navigate = useNavigate();
  const { user, logout, isLoading } = useAuthStore();
  const displayName = user?.name || user?.email || '';

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch {
      toast.error('Failed to logout');
    }
  };

  return (
    <header className="sticky top-0 z-10 h-16 border-b bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70">
      <div className="flex h-full items-center justify-between gap-4 px-4 lg:px-6 xl:px-8">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open menu</span>
          </Button>
          <span className="font-semibold lg:hidden">Alumni Admin</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
            >
              {initialsOf(displayName)}
            </span>
            <div className="text-right leading-tight sm:text-left">
              <p className="text-sm font-medium">{displayName}</p>
              {user?.name && <p className="text-xs text-muted-foreground">{user.email}</p>}
            </div>
          </div>
          <div className="hidden sm:block h-8 w-px bg-border" />
          <Button variant="ghost" size="sm" onClick={handleLogout} disabled={isLoading}>
            <LogOut className="h-4 w-4" />
            <span className="ml-2">Logout</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
