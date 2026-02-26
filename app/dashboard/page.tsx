'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Navbar } from '@/components/dashboard/Navbar';
import { MapView } from '@/components/map/MapView';
import { SimulateRunPanel } from '@/components/map/SimulateRunPanel';
import { Button } from '@/components/ui/Button';
import { Play, Square } from 'lucide-react';
import { 
  coordinatesToPolygon, 
  isClosedLoop, 
  calculatePolygonArea,
  geoJSONToWKT 
} from '@/lib/utils/geospatial';
import type { UserWithTeam, Coordinate } from '@/types';

interface MapTerritory {
  id: string;
  team_id: string;
  boundary: string;
  color: string;
  area_sq_meters: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserWithTeam | null>(null);
  const [territories, setTerritories] = useState<MapTerritory[]>([]);
  const [simulateMode, setSimulateMode] = useState(false);
  const [simulatePoints, setSimulatePoints] = useState<Coordinate[]>([]);
  const [loading, setLoading] = useState(false);

  const loadUserAndTerritories = useCallback(async () => {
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

    const { data: territoriesData } = await supabase
      .from('territories')
      .select('*')
      .eq('is_active', true);

    if (territoriesData) {
      const { data: teamsData } = await supabase
        .from('teams')
        .select('id, color_hex');

      const teamColorMap = new Map((teamsData || []).map((team) => [team.id, team.color_hex]));

      const mappedTerritories = territoriesData.map((territory) => ({
        id: territory.id,
        team_id: territory.team_id,
        boundary: territory.boundary,
        area_sq_meters: territory.area_sq_meters,
        color: teamColorMap.get(territory.team_id) || '#00D9FF',
      }));

      setTerritories(mappedTerritories);
    }
  }, [router]);

  useEffect(() => {
    loadUserAndTerritories();
  }, [loadUserAndTerritories]);

  const handleMapClick = useCallback((lng: number, lat: number) => {
    if (simulateMode) {
      setSimulatePoints(prev => [...prev, { lat, lng }]);
    }
  }, [simulateMode]);

  const handleClearPoints = () => {
    setSimulatePoints([]);
  };

  const handleCompleteRun = async () => {
    if (!user || !user.team_id || simulatePoints.length < 3) return;

    setLoading(true);
    try {
      const polygon = coordinatesToPolygon(simulatePoints);
      if (!polygon) throw new Error('Invalid polygon');

      const area = calculatePolygonArea(polygon);
      const wkt = geoJSONToWKT(polygon);

      const lineString = {
        type: 'LineString' as const,
        coordinates: simulatePoints.map(p => [p.lng, p.lat] as [number, number])
      };
      const lineWKT = geoJSONToWKT(lineString);

      const now = new Date().toISOString();
      
      const { data: run, error: runError } = await supabase
        .from('runs')
        .insert({
          user_id: user.id,
          team_id: user.team_id,
          gps_path: lineWKT,
          distance_meters: area / 100,
          start_time: now,
          end_time: now,
        })
        .select()
        .single();

      if (runError) throw runError;

      const { error: territoryError } = await supabase
        .from('territories')
        .insert({
          team_id: user.team_id,
          captured_by_user_id: user.id,
          run_id: run.id,
          boundary: wkt,
          area_sq_meters: area,
          is_active: true,
        });

      if (territoryError) throw territoryError;

      setSimulatePoints([]);
      setSimulateMode(false);
      await loadUserAndTerritories();
    } catch (error: any) {
      console.error('Error completing run:', error);
      alert(error.message || 'Failed to complete run');
    } finally {
      setLoading(false);
    }
  };

  const canComplete = simulatePoints.length >= 3 && isClosedLoop(simulatePoints);
  const simulatePath = simulatePoints.map(p => [p.lng, p.lat] as [number, number]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-neon-blue text-xl font-bold">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <Navbar user={user} />
      
      <div className="flex-1 min-h-0 relative">
        <MapView 
          territories={territories}
          onMapClick={handleMapClick}
          simulateMode={simulateMode}
          simulatePath={simulatePath}
        />

        {simulateMode && (
          <SimulateRunPanel
            points={simulatePoints}
            onClear={handleClearPoints}
            onComplete={handleCompleteRun}
            isLoading={loading}
            canComplete={canComplete}
          />
        )}

        <div className="absolute bottom-4 right-4 z-10">
          <Button
            variant={simulateMode ? 'danger' : 'primary'}
            size="lg"
            onClick={() => {
              setSimulateMode(!simulateMode);
              if (simulateMode) {
                setSimulatePoints([]);
              }
            }}
            className="shadow-2xl"
          >
            {simulateMode ? (
              <>
                <Square className="w-5 h-5 mr-2" />
                Stop Simulation
              </>
            ) : (
              <>
                <Play className="w-5 h-5 mr-2" />
                Simulate Run
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
