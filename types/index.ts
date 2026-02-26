import type { Database } from './database';

export type Team = Database['public']['Tables']['teams']['Row'];
export type User = Database['public']['Tables']['users']['Row'];
export type Run = Database['public']['Tables']['runs']['Row'];
export type Territory = Database['public']['Tables']['territories']['Row'];
export type TerritorySteal = Database['public']['Tables']['territory_steals']['Row'];
export type TeamJoinRequest = Database['public']['Tables']['team_join_requests']['Row'];

export type AppRole = 'PLATFORM_ADMIN' | 'TEAM_OWNER' | 'TEAM_MEMBER' | 'UNAFFILIATED';

export interface TeamWithStats extends Team {
  member_count?: number;
  rank?: number;
}

export interface UserWithTeam extends User {
  team?: Team | null;
}

export interface TerritoryWithDetails extends Territory {
  team?: Team;
  captured_by?: User;
}

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface GeoJSONLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: [number, number][][];
}
