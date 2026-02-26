-- ============================================
-- TURFTRACK DATABASE SCHEMA
-- PostgreSQL with PostGIS Extension
-- ============================================

-- Enable PostGIS for geospatial data
CREATE EXTENSION IF NOT EXISTS postgis;

-- Define User Roles for RBAC hierarchy
CREATE TYPE app_role AS ENUM ('PLATFORM_ADMIN', 'TEAM_OWNER', 'TEAM_MEMBER', 'UNAFFILIATED');

-- Join request lifecycle
CREATE TYPE join_request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- ============================================
-- TEAMS TABLE
-- ============================================
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) UNIQUE NOT NULL,
    color_hex VARCHAR(7) NOT NULL,
    total_area_captured FLOAT DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id),
    username VARCHAR(50) UNIQUE NOT NULL,
    role app_role DEFAULT 'UNAFFILIATED',
    team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- RUNS TABLE (Stores the raw GPS track)
-- ============================================
CREATE TABLE runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    gps_path GEOMETRY(LineString, 4326) NOT NULL,
    distance_meters FLOAT NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL
);

-- ============================================
-- TERRITORIES TABLE (The captured zones)
-- ============================================
CREATE TABLE territories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    captured_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    run_id UUID REFERENCES runs(id) ON DELETE CASCADE,
    boundary GEOMETRY(Polygon, 4326) NOT NULL,
    area_sq_meters FLOAT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    captured_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TERRITORY STEALS TABLE (Activity Feed Log)
-- ============================================
CREATE TABLE territory_steals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    new_territory_id UUID REFERENCES territories(id),
    victim_team_id UUID REFERENCES teams(id),
    thief_team_id UUID REFERENCES teams(id),
    stolen_area_sq_meters FLOAT NOT NULL,
    stolen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TEAM JOIN REQUESTS TABLE
-- ============================================
CREATE TABLE team_join_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    status join_request_status DEFAULT 'PENDING' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_users_team_id ON users(team_id);
CREATE INDEX idx_runs_user_id ON runs(user_id);
CREATE INDEX idx_runs_team_id ON runs(team_id);
CREATE INDEX idx_territories_team_id ON territories(team_id);
CREATE INDEX idx_territories_is_active ON territories(is_active);
CREATE INDEX idx_team_join_requests_team_status ON team_join_requests(team_id, status);
CREATE UNIQUE INDEX idx_team_join_requests_pending_unique
    ON team_join_requests(team_id, user_id)
    WHERE status = 'PENDING';

-- Spatial indexes for geospatial queries
CREATE INDEX idx_runs_gps_path ON runs USING GIST(gps_path);
CREATE INDEX idx_territories_boundary ON territories USING GIST(boundary);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE territory_steals ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_join_requests ENABLE ROW LEVEL SECURITY;

-- Users can read all users
CREATE POLICY "Users are viewable by everyone" ON users
    FOR SELECT USING (true);

-- Users can create their own profile row after sign up
CREATE POLICY "Users can insert own profile" ON users
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND role = (SELECT self_user.role FROM users AS self_user WHERE self_user.id = auth.uid())
        AND team_id IS NOT DISTINCT FROM (SELECT self_user.team_id FROM users AS self_user WHERE self_user.id = auth.uid())
    );

-- Team owners can add/remove members in their own team (but cannot promote to owner/admin)
CREATE POLICY "Team owners can manage their members" ON users
    FOR UPDATE USING (
        EXISTS (
            SELECT 1
            FROM users owner
            WHERE owner.id = auth.uid()
            AND owner.role = 'TEAM_OWNER'
            AND owner.team_id = users.team_id
        )
        AND users.id <> auth.uid()
    )
    WITH CHECK (
        (
            role = 'TEAM_MEMBER'
            AND team_id = (
                SELECT owner.team_id
                FROM users owner
                WHERE owner.id = auth.uid()
                AND owner.role = 'TEAM_OWNER'
            )
        )
        OR (role = 'UNAFFILIATED' AND team_id IS NULL)
    );

-- Platform admins can manage any user
CREATE POLICY "Platform admins can manage users" ON users
    FOR UPDATE USING (
        EXISTS (
            SELECT 1
            FROM users admin
            WHERE admin.id = auth.uid()
            AND admin.role = 'PLATFORM_ADMIN'
        )
    )
    WITH CHECK (true);

-- Teams are viewable by everyone
CREATE POLICY "Teams are viewable by everyone" ON teams
    FOR SELECT USING (true);

-- Only team owners can update their team
CREATE POLICY "Team owners can update their team" ON teams
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.team_id = teams.id 
            AND users.role = 'TEAM_OWNER'
        )
    );

-- Team owners can create teams
CREATE POLICY "Authenticated users can create teams" ON teams
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1
            FROM users self_user
            WHERE self_user.id = auth.uid()
            AND self_user.team_id IS NULL
            AND self_user.role = 'UNAFFILIATED'
        )
    );

-- Runs are viewable by everyone
CREATE POLICY "Runs are viewable by everyone" ON runs
    FOR SELECT USING (true);

-- Users can insert their own runs
CREATE POLICY "Users can insert own runs" ON runs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Territories are viewable by everyone
CREATE POLICY "Territories are viewable by everyone" ON territories
    FOR SELECT USING (true);

-- Users can insert territories for their runs
CREATE POLICY "Users can insert territories" ON territories
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM runs 
            WHERE runs.id = territories.run_id 
            AND runs.user_id = auth.uid()
        )
    );

-- Territory steals are viewable by everyone
CREATE POLICY "Territory steals are viewable by everyone" ON territory_steals
    FOR SELECT USING (true);

-- Users can view their own requests; owners/admins can view team requests
CREATE POLICY "Users and owners can view join requests" ON team_join_requests
    FOR SELECT USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1
            FROM users owner
            WHERE owner.id = auth.uid()
            AND owner.role = 'TEAM_OWNER'
            AND owner.team_id = team_join_requests.team_id
        )
        OR EXISTS (
            SELECT 1
            FROM users admin
            WHERE admin.id = auth.uid()
            AND admin.role = 'PLATFORM_ADMIN'
        )
    );

-- Unaffiliated users can request to join a team
CREATE POLICY "Users can request team join" ON team_join_requests
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND status = 'PENDING'
        AND EXISTS (
            SELECT 1
            FROM users self_user
            WHERE self_user.id = auth.uid()
            AND self_user.team_id IS NULL
            AND self_user.role = 'UNAFFILIATED'
        )
    );

-- Users can cancel their own pending requests
CREATE POLICY "Users can cancel own join request" ON team_join_requests
    FOR DELETE USING (user_id = auth.uid() AND status = 'PENDING');

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to create a public profile row when a new auth user is created
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
DECLARE
    requested_username TEXT;
BEGIN
    requested_username := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''),
        SPLIT_PART(NEW.email, '@', 1)
    );

    INSERT INTO users (id, username, role)
    VALUES (NEW.id, requested_username, 'UNAFFILIATED');

    RETURN NEW;
EXCEPTION
    WHEN unique_violation THEN
        INSERT INTO users (id, username, role)
        VALUES (
            NEW.id,
            requested_username || '_' || SUBSTRING(REPLACE(NEW.id::TEXT, '-', '') FROM 1 FOR 6),
            'UNAFFILIATED'
        );
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_create_user_profile ON auth.users;
CREATE TRIGGER trigger_create_user_profile
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION create_user_profile();

-- Function to assign the creator as team owner when a team is created
CREATE OR REPLACE FUNCTION assign_team_owner_on_team_create()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE users
    SET team_id = NEW.id,
        role = 'TEAM_OWNER'
    WHERE id = auth.uid()
      AND team_id IS NULL
      AND role = 'UNAFFILIATED';

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_assign_team_owner_on_team_create ON teams;
CREATE TRIGGER trigger_assign_team_owner_on_team_create
AFTER INSERT ON teams
FOR EACH ROW
EXECUTE FUNCTION assign_team_owner_on_team_create();

-- Function to approve a team join request (owner/admin only)
CREATE OR REPLACE FUNCTION approve_team_join_request(p_request_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    target_request team_join_requests%ROWTYPE;
    owner_team_id UUID;
    is_admin BOOLEAN;
BEGIN
    SELECT *
    INTO target_request
    FROM team_join_requests
    WHERE id = p_request_id
      AND status = 'PENDING'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Join request not found or already processed';
    END IF;

    SELECT team_id
    INTO owner_team_id
    FROM users
    WHERE id = auth.uid()
      AND role = 'TEAM_OWNER';

    SELECT EXISTS (
        SELECT 1
        FROM users admin
        WHERE admin.id = auth.uid()
          AND admin.role = 'PLATFORM_ADMIN'
    )
    INTO is_admin;

    IF NOT is_admin AND owner_team_id IS DISTINCT FROM target_request.team_id THEN
        RAISE EXCEPTION 'Not authorized to approve this request';
    END IF;

    UPDATE users
    SET team_id = target_request.team_id,
        role = 'TEAM_MEMBER'
    WHERE id = target_request.user_id
      AND team_id IS NULL
      AND role = 'UNAFFILIATED';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'User is no longer eligible to join this team';
    END IF;

    UPDATE team_join_requests
    SET status = 'APPROVED',
        reviewed_at = NOW(),
        reviewed_by = auth.uid()
    WHERE id = target_request.id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to reject a team join request (owner/admin only)
CREATE OR REPLACE FUNCTION reject_team_join_request(p_request_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    target_request team_join_requests%ROWTYPE;
    owner_team_id UUID;
    is_admin BOOLEAN;
BEGIN
    SELECT *
    INTO target_request
    FROM team_join_requests
    WHERE id = p_request_id
      AND status = 'PENDING'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Join request not found or already processed';
    END IF;

    SELECT team_id
    INTO owner_team_id
    FROM users
    WHERE id = auth.uid()
      AND role = 'TEAM_OWNER';

    SELECT EXISTS (
        SELECT 1
        FROM users admin
        WHERE admin.id = auth.uid()
          AND admin.role = 'PLATFORM_ADMIN'
    )
    INTO is_admin;

    IF NOT is_admin AND owner_team_id IS DISTINCT FROM target_request.team_id THEN
        RAISE EXCEPTION 'Not authorized to reject this request';
    END IF;

    UPDATE team_join_requests
    SET status = 'REJECTED',
        reviewed_at = NOW(),
        reviewed_by = auth.uid()
    WHERE id = target_request.id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION approve_team_join_request(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION reject_team_join_request(UUID) TO authenticated;

-- Function to update team total area when territory is added/removed
CREATE OR REPLACE FUNCTION update_team_total_area()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        UPDATE teams
        SET total_area_captured = (
            SELECT COALESCE(SUM(area_sq_meters), 0)
            FROM territories
            WHERE team_id = NEW.team_id AND is_active = true
        )
        WHERE id = NEW.team_id;
    END IF;
    
    IF TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN
        UPDATE teams
        SET total_area_captured = (
            SELECT COALESCE(SUM(area_sq_meters), 0)
            FROM territories
            WHERE team_id = OLD.team_id AND is_active = true
        )
        WHERE id = OLD.team_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update team total area
CREATE TRIGGER trigger_update_team_area
AFTER INSERT OR UPDATE OR DELETE ON territories
FOR EACH ROW
EXECUTE FUNCTION update_team_total_area();
