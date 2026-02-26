'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Users, Plus } from 'lucide-react';
import { getRandomNeonColor } from '@/lib/utils/colors';
import type { Team } from '@/types';

export default function OnboardingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose');
  const [teamName, setTeamName] = useState('');
  const [teamColor, setTeamColor] = useState(getRandomNeonColor());
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    const { data } = await supabase
      .from('teams')
      .select('*')
      .order('total_area_captured', { ascending: false })
      .limit(10);
    
    if (data) setTeams(data);
  };

  const handleCreateTeam = async () => {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
          name: teamName,
          color_hex: teamColor,
        })
        .select()
        .single();

      if (teamError) throw teamError;

      if (!team) throw new Error('Failed to create team');

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinTeam = async (teamId: string) => {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error: requestError } = await supabase
        .from('team_join_requests')
        .insert({
          team_id: teamId,
          user_id: user.id,
          status: 'PENDING',
        });

      if (requestError) {
        if (requestError.code === '23505') {
          throw new Error('You already have a pending request for this team');
        }

        throw requestError;
      }

      setMessage('Join request sent. A team owner must approve your request.');
      setMode('choose');
    } catch (err: any) {
      setError(err.message || 'Failed to send join request');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'choose') {
    return (
      <AuthLayout 
        title="Choose Your Path" 
        subtitle="Create a new team or join an existing one"
      >
        <div className="space-y-4">
          {message && (
            <div className="p-3 rounded-lg bg-neon-green/10 border border-neon-green/50 text-neon-green text-sm">
              {message}
            </div>
          )}

          <Card 
            variant="glass" 
            hover 
            className="cursor-pointer"
            onClick={() => setMode('create')}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-neon-blue/20 flex items-center justify-center">
                <Plus className="w-6 h-6 text-neon-blue" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Create New Team</h3>
                <p className="text-sm text-white/60">Become a Team Owner</p>
              </div>
            </div>
          </Card>

          <Card 
            variant="glass" 
            hover 
            className="cursor-pointer"
            onClick={() => setMode('join')}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-neon-green/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-neon-green" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Join Existing Team</h3>
                <p className="text-sm text-white/60">Become a Team Member</p>
              </div>
            </div>
          </Card>
        </div>
      </AuthLayout>
    );
  }

  if (mode === 'create') {
    return (
      <AuthLayout 
        title="Create Your Team" 
        subtitle="Choose a name and color for your team"
      >
        <div className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-neon-pink/10 border border-neon-pink/50 text-neon-pink text-sm">
              {error}
            </div>
          )}

          <Input
            label="Team Name"
            type="text"
            placeholder="The Speedsters"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-semibold mb-2 text-white/90">
              Team Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={teamColor}
                onChange={(e) => setTeamColor(e.target.value)}
                className="w-16 h-16 rounded-lg cursor-pointer"
              />
              <Input
                type="text"
                value={teamColor}
                onChange={(e) => setTeamColor(e.target.value)}
                placeholder="#00D9FF"
                className="flex-1"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="ghost"
              onClick={() => setMode('choose')}
              className="flex-1"
            >
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateTeam}
              loading={loading}
              disabled={!teamName}
              neonColor={teamColor}
              className="flex-1"
            >
              Create Team
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout 
      title="Join a Team" 
      subtitle="Select a team to join"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-neon-pink/10 border border-neon-pink/50 text-neon-pink text-sm">
            {error}
          </div>
        )}

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {teams.map((team) => (
            <Card 
              key={team.id} 
              variant="glass" 
              hover 
              className="cursor-pointer"
              onClick={() => handleJoinTeam(team.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-full"
                    style={{ backgroundColor: team.color_hex }}
                  />
                  <div>
                    <h3 className="font-bold">{team.name}</h3>
                    <p className="text-sm text-white/60">
                      {(team.total_area_captured / 1_000_000).toFixed(2)} km²
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Button
          variant="ghost"
          onClick={() => setMode('choose')}
          className="w-full"
        >
          Back
        </Button>
      </div>
    </AuthLayout>
  );
}
