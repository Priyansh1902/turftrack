'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

export default function HomePage() {
  const router = useRouter();

  const checkAuth = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const { data: userData } = await supabase
        .from('users')
        .select('role, team_id')
        .eq('id', session.user.id)
        .single();

      if (userData?.role === 'PLATFORM_ADMIN') {
        router.push('/admin');
      } else if (userData?.team_id) {
        router.push('/dashboard');
      } else {
        router.push('/onboarding');
      }
    } else {
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-neon-blue text-xl font-bold">
        Loading...
      </div>
    </div>
  );
}
