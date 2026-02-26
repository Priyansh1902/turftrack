'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Navbar } from '@/components/dashboard/Navbar';
import { Card } from '@/components/ui/Card';
import { Trophy, Medal, Award } from 'lucide-react';
import { formatArea } from '@/lib/utils/geospatial';
import { motion } from 'framer-motion';
import type { UserWithTeam, TeamWithStats, Team as TeamRow } from '@/types';

export default function LeaderboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserWithTeam | null>(null);
  const [teams, setTeams] = useState<TeamWithStats[]>([]);

  const loadLeaderboard = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      router.push('/login');
      return;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('*, team:teams(*)')
      .eq('id', session.user.id)
      .single();

    if (userData) {
      setUser(userData as any);
    }

    const { data: teamsData } = await supabase
      .from('teams')
      .select('*')
      .order('total_area_captured', { ascending: false });

    if (teamsData) {
      const typedTeams = teamsData as TeamRow[];

      const teamsWithMembers = await Promise.all(
        typedTeams.map(async (team, index) => {
          const { count } = await supabase
            .from('users')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);

          return {
            ...team,
            member_count: count || 0,
            rank: index + 1,
          };
        })
      );

      setTeams(teamsWithMembers);
    }
  }, [router]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-neon-blue text-xl font-bold">
          Loading...
        </div>
      </div>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-neon-yellow" />;
      case 2:
        return <Medal className="w-6 h-6 text-white/60" />;
      case 3:
        return <Award className="w-6 h-6 text-neon-pink" />;
      default:
        return <span className="text-lg font-bold text-white/40">#{rank}</span>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />
      
      <div className="flex-1 p-6 max-w-4xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2 neon-text" style={{ color: '#FFD600' }}>
            Global Leaderboard
          </h1>
          <p className="text-white/60">
            Top teams ranked by total territory captured
          </p>
        </div>

        <div className="space-y-3">
          {teams.map((team, index) => {
            const isUserTeam = user.team_id === team.id;
            
            return (
              <motion.div
                key={team.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card 
                  variant={isUserTeam ? 'glass-strong' : 'glass'} 
                  hover
                  className={isUserTeam ? 'ring-2 ring-neon-blue' : ''}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 flex items-center justify-center">
                      {getRankIcon(team.rank || index + 1)}
                    </div>

                    <div 
                      className="w-12 h-12 rounded-full flex-shrink-0"
                      style={{ backgroundColor: team.color_hex }}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold truncate">
                          {team.name}
                        </h3>
                        {isUserTeam && (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-neon-blue/20 text-neon-blue">
                            Your Team
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-white/60">
                        {team.member_count} member{team.member_count !== 1 ? 's' : ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-2xl font-black" style={{ color: team.color_hex }}>
                        {formatArea(team.total_area_captured)}
                      </p>
                      <p className="text-xs text-white/40">territory</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}

          {teams.length === 0 && (
            <Card variant="glass">
              <p className="text-center text-white/60 py-8">
                No teams yet. Be the first to capture territory!
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
