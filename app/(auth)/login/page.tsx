'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) throw signInError;

      if (data.user) {
        const { data: userData } = await supabase
          .from('users')
          .select('role, team_id')
          .eq('id', data.user.id)
          .single();

        if (userData?.role === 'PLATFORM_ADMIN') {
          router.push('/admin');
        } else if (userData?.team_id) {
          router.push('/dashboard');
        } else {
          router.push('/onboarding');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout 
      title="TurfTrack" 
      subtitle="Login to dominate the map"
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-neon-pink/10 border border-neon-pink/50 text-neon-pink text-sm">
            {error}
          </div>
        )}

        <Input
          label="Email"
          type="email"
          placeholder="runner@turftrack.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          className="w-full"
        >
          Login
        </Button>

        <div className="text-center text-sm text-white/60">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-neon-blue hover:underline font-semibold">
            Register
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
