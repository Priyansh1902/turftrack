'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Map, Users, Trophy, Shield, LogOut, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/lib/supabase/client';
import type { UserWithTeam } from '@/types';

interface NavbarProps {
  user: UserWithTeam;
}

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const roleLabel = user.role.replace(/_/g, ' ');

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const navItems = [
    { href: '/dashboard', icon: Map, label: 'Map' },
    { href: '/team', icon: Users, label: 'Team' },
    { href: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
    ...(user.role === 'PLATFORM_ADMIN'
      ? [{ href: '/admin', icon: Shield, label: 'Admin' }]
      : []),
  ];

  return (
    <nav className="glass-strong border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center neon-glow">
                <Map className="w-5 h-5" />
              </div>
              <span className="text-xl font-black neon-text" style={{ color: '#00D9FF' }}>
                TurfTrack
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button variant="ghost" size="sm" className="gap-2">
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Button>
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4">
            {user.team && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg glass">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: user.team.color_hex }}
                />
                <span className="text-sm font-semibold">{user.team.name}</span>
              </div>
            )}

            <div className="px-3 py-1.5 rounded-lg glass">
              <span className="text-sm text-white/60">@{user.username}</span>
            </div>

            <div className="px-3 py-1.5 rounded-lg glass border border-white/20">
              <span className="text-xs tracking-wide text-white/70">{roleLabel}</span>
            </div>

            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>

          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="md:hidden border-t border-white/10"
        >
          <div className="px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Button>
              </Link>
            ))}
            
            <div className="pt-2 border-t border-white/10">
              <div className="mb-2 px-2 py-1.5 rounded-lg glass border border-white/20 text-xs tracking-wide text-white/70">
                Role: {roleLabel}
              </div>

              <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </nav>
  );
}
