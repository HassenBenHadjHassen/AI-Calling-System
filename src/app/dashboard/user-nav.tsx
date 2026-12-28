'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from '@/lib/auth-client';
import { LogOut } from 'lucide-react';

export default function UserNav({
  user,
}: {
  user: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
    assignedBusiness?: string | null;
  };
}) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
    } catch {
      // ignore
    }
    router.push('/login');
  };

  const business = user.assignedBusiness === 'CABINET_MICHELLE'
    ? 'Cabinet Michelle'
    : user.assignedBusiness === 'DANI_BATIMENT' ? 'Dani Bâtiment' : 'Administration';

  return (
    <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
        <div className="account-avatar w-9 h-9 rounded-full font-semibold flex items-center justify-center text-sm">
          {user.name ? user.name.slice(0, 1).toUpperCase() : 'U'}
        </div>
        <div className="hidden sm:block text-left">
          <div className="flex items-center gap-1.5">
            <p className="font-semibold text-slate-900 leading-tight truncate max-w-[130px]">
              {user.name || 'Opérateur'}
            </p>
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#fff2e9] text-[var(--accent)]">
                {business}
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate max-w-[180px]">
            {user.email || ''}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={isSigningOut}
        title="Se déconnecter"
        aria-label="Se déconnecter"
        className="cursor-pointer px-2 py-1 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors text-xs font-medium flex items-center gap-1 disabled:opacity-50"
      >
        <LogOut size={18} />
        <span className="hidden md:inline">{isSigningOut ? 'Déconnexion…' : 'Déconnexion'}</span>
      </button>
    </div>
  );
}
