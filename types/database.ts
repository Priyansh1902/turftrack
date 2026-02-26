export type AppRole = 'PLATFORM_ADMIN' | 'TEAM_OWNER' | 'TEAM_MEMBER' | 'UNAFFILIATED';
export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Database {
  public: {
    Tables: {
      teams: {
        Row: {
          id: string;
          name: string;
          color_hex: string;
          total_area_captured: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          color_hex: string;
          total_area_captured?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          color_hex?: string;
          total_area_captured?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      users: {
        Row: {
          id: string;
          username: string;
          role: AppRole;
          team_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          role?: AppRole;
          team_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          role?: AppRole;
          team_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      runs: {
        Row: {
          id: string;
          user_id: string;
          team_id: string;
          gps_path: string;
          distance_meters: number;
          start_time: string;
          end_time: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          team_id: string;
          gps_path: string;
          distance_meters: number;
          start_time: string;
          end_time: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          team_id?: string;
          gps_path?: string;
          distance_meters?: number;
          start_time?: string;
          end_time?: string;
        };
        Relationships: [];
      };
      territories: {
        Row: {
          id: string;
          team_id: string;
          captured_by_user_id: string | null;
          run_id: string;
          boundary: string;
          area_sq_meters: number;
          is_active: boolean;
          captured_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          captured_by_user_id?: string | null;
          run_id: string;
          boundary: string;
          area_sq_meters: number;
          is_active?: boolean;
          captured_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          captured_by_user_id?: string | null;
          run_id?: string;
          boundary?: string;
          area_sq_meters?: number;
          is_active?: boolean;
          captured_at?: string;
        };
        Relationships: [];
      };
      territory_steals: {
        Row: {
          id: string;
          new_territory_id: string;
          victim_team_id: string;
          thief_team_id: string;
          stolen_area_sq_meters: number;
          stolen_at: string;
        };
        Insert: {
          id?: string;
          new_territory_id: string;
          victim_team_id: string;
          thief_team_id: string;
          stolen_area_sq_meters: number;
          stolen_at?: string;
        };
        Update: {
          id?: string;
          new_territory_id?: string;
          victim_team_id?: string;
          thief_team_id?: string;
          stolen_area_sq_meters?: number;
          stolen_at?: string;
        };
        Relationships: [];
      };
      team_join_requests: {
        Row: {
          id: string;
          team_id: string;
          user_id: string;
          status: JoinRequestStatus;
          created_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
        };
        Insert: {
          id?: string;
          team_id: string;
          user_id: string;
          status?: JoinRequestStatus;
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          id?: string;
          team_id?: string;
          user_id?: string;
          status?: JoinRequestStatus;
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {};
    Functions: {
      approve_team_join_request: {
        Args: {
          p_request_id: string;
        };
        Returns: boolean;
      };
      reject_team_join_request: {
        Args: {
          p_request_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: AppRole;
      join_request_status: JoinRequestStatus;
    };
    CompositeTypes: {};
  };
}
