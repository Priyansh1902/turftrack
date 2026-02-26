'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/dashboard/Navbar';
import { Card } from '@/components/ui/Card';
import { supabase } from '@/lib/supabase/client';
import type { User, UserWithTeam } from '@/types';

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserWithTeam | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    setError('');

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      router.push('/login');
      return;
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, username, role, team_id, created_at')
      .eq('id', session.user.id)
      .single();

    if (userError || !userData) {
      router.push('/login');
      return;
    }

    if (userData.role !== 'PLATFORM_ADMIN') {
      router.push('/dashboard');
      return;
    }

    setCurrentUser({ ...userData, team: null });

    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (usersError) {
      setError(usersError.message);
      setLoading(false);
      return;
    }

    setUsers(usersData || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-neon-blue text-xl font-bold">Loading...</div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={currentUser} />

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2">Admin Console</h1>
          <p className="text-white/60">Manage platform users and monitor role assignments.</p>
        </div>

        {error && (
          <Card variant="glass-strong" className="mb-6 border border-neon-pink/40">
            <p className="text-neon-pink text-sm">{error}</p>
          </Card>
        )}

        <Card variant="glass">
          <h2 className="text-2xl font-bold mb-4">All Users</h2>
          <div className="space-y-2">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 rounded-lg glass hover:glass-strong transition-all"
              >
                <div>
                  <p className="font-semibold">{user.username}</p>
                  <p className="text-xs text-white/50">{user.id}</p>
                </div>

                <div className="text-sm px-3 py-1.5 rounded-lg border border-white/20 text-white/80">
                  {user.role}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
