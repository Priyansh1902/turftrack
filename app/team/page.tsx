'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Navbar } from '@/components/dashboard/Navbar';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MapPin, Users, Crown, UserMinus, Edit, Check, X } from 'lucide-react';
import { formatArea } from '@/lib/utils/geospatial';
import type { UserWithTeam, User, TeamJoinRequest } from '@/types';

type PendingJoinRequest = Pick<TeamJoinRequest, 'id' | 'team_id' | 'user_id' | 'status' | 'created_at'> & {
  username: string;
};

export default function TeamPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserWithTeam | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamColor, setTeamColor] = useState('');
  const [pendingRequests, setPendingRequests] = useState<PendingJoinRequest[]>([]);
  const [requestActionLoading, setRequestActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadTeamData = useCallback(async () => {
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
      setTeamName((userData as any).team?.name || '');
      setTeamColor((userData as any).team?.color_hex || '');

      if ((userData as any).team_id) {
        const currentTeamId = (userData as any).team_id as string;
        const { data: membersData } = await supabase
          .from('users')
          .select('*')
          .eq('team_id', currentTeamId);

        if (membersData) {
          setMembers(membersData);
        }

        if ((userData as any).role === 'TEAM_OWNER') {
          const { data: pendingData } = await supabase
            .from('team_join_requests')
            .select('id, team_id, user_id, status, created_at')
            .eq('team_id', currentTeamId)
            .eq('status', 'PENDING')
            .order('created_at', { ascending: true });

          if (pendingData && pendingData.length > 0) {
            const requesterIds = pendingData.map((request) => request.user_id);

            const { data: requesterProfiles } = await supabase
              .from('users')
              .select('id, username')
              .in('id', requesterIds);

            const usernameById = new Map(
              (requesterProfiles || []).map((profile) => [profile.id, profile.username])
            );

            setPendingRequests(
              pendingData.map((request) => ({
                ...request,
                username: usernameById.get(request.user_id) || 'Unknown user',
              }))
            );
          } else {
            setPendingRequests([]);
          }
        } else {
          setPendingRequests([]);
        }
      } else {
        setMembers([]);
        setPendingRequests([]);
      }
    }
  }, [router]);

  useEffect(() => {
    loadTeamData();
  }, [loadTeamData]);

  const handleUpdateTeam = async () => {
    if (!user?.team?.id) return;

    const { error } = await supabase
      .from('teams')
      .update({
        name: teamName,
        color_hex: teamColor,
      })
      .eq('id', user.team.id);

    if (!error) {
      setEditMode(false);
      await loadTeamData();
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    const { error } = await supabase
      .from('users')
      .update({
        team_id: null,
        role: 'UNAFFILIATED',
      })
      .eq('id', memberId);

    if (!error) {
      await loadTeamData();
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    setError('');
    setRequestActionLoading(requestId);

    const { error: approveError } = await supabase.rpc('approve_team_join_request', {
      p_request_id: requestId,
    });

    if (approveError) {
      setError(approveError.message || 'Failed to approve request');
    } else {
      await loadTeamData();
    }

    setRequestActionLoading(null);
  };

  const handleRejectRequest = async (requestId: string) => {
    setError('');
    setRequestActionLoading(requestId);

    const { error: rejectError } = await supabase.rpc('reject_team_join_request', {
      p_request_id: requestId,
    });

    if (rejectError) {
      setError(rejectError.message || 'Failed to reject request');
    } else {
      await loadTeamData();
    }

    setRequestActionLoading(null);
  };

  if (!user || !user.team) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-white/60 mb-4">You are not part of a team</p>
          <Button onClick={() => router.push('/onboarding')}>
            Join or Create Team
          </Button>
        </div>
      </div>
    );
  }

  const isOwner = user.role === 'TEAM_OWNER';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />
      
      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          {error && (
            <Card variant="glass-strong" className="mb-6 border border-neon-pink/40">
              <p className="text-neon-pink text-sm">{error}</p>
            </Card>
          )}

          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div 
                className="w-16 h-16 rounded-full"
                style={{ backgroundColor: user.team.color_hex }}
              />
              <div>
                <h1 className="text-4xl font-black">{user.team.name}</h1>
                <p className="text-white/60">
                  {isOwner ? 'Team Owner' : 'Team Member'}
                </p>
              </div>
            </div>

            {isOwner && !editMode && (
              <Button variant="secondary" onClick={() => setEditMode(true)}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Team
              </Button>
            )}
          </div>

          {editMode && (
            <Card variant="glass-strong" className="mb-6">
              <h3 className="text-lg font-bold mb-4">Edit Team Settings</h3>
              <div className="space-y-4">
                <Input
                  label="Team Name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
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
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setEditMode(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={handleUpdateTeam} className="flex-1">
                    Save Changes
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {isOwner && (
            <Card variant="glass-strong" className="mb-6">
              <h3 className="text-lg font-bold mb-4">Pending Join Requests</h3>

              {pendingRequests.length === 0 ? (
                <p className="text-sm text-white/60">No pending requests right now.</p>
              ) : (
                <div className="space-y-2">
                  {pendingRequests.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-4 rounded-lg glass hover:glass-strong transition-all"
                    >
                      <div>
                        <p className="font-semibold">{request.username}</p>
                        <p className="text-xs text-white/50">
                          Requested {new Date(request.created_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRejectRequest(request.id)}
                          loading={requestActionLoading === request.id}
                        >
                          <X className="w-4 h-4" />
                        </Button>

                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleApproveRequest(request.id)}
                          loading={requestActionLoading === request.id}
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatsCard
              title="Total Territory"
              value={formatArea(user.team.total_area_captured)}
              icon={MapPin}
              color="#00D9FF"
            />
            <StatsCard
              title="Team Members"
              value={members.length}
              icon={Users}
              color="#00FF88"
            />
            <StatsCard
              title="Global Rank"
              value="#-"
              icon={Crown}
              color="#FFD600"
              subtitle="Coming soon"
            />
          </div>
        </div>

        <Card variant="glass">
          <h2 className="text-2xl font-bold mb-4">Team Members</h2>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-4 rounded-lg glass hover:glass-strong transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center">
                    <span className="font-bold">
                      {member.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold">{member.username}</p>
                    <p className="text-sm text-white/60">
                      {member.role === 'TEAM_OWNER' ? 'Team Owner' : 'Member'}
                    </p>
                  </div>
                </div>

                {isOwner && member.id !== user.id && member.role !== 'TEAM_OWNER' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    <UserMinus className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
