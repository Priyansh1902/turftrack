# TurfTrack Setup Guide

Complete step-by-step guide to get TurfTrack running locally.

## Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)

## Step 1: Install Dependencies

```bash
cd turftrack
npm install
```

## Step 2: Set Up Supabase

### 2.1 Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Fill in project details and wait for setup to complete

### 2.2 Enable PostGIS Extension

1. In your Supabase dashboard, go to **Database** → **Extensions**
2. Search for "postgis"
3. Click **Enable** on the PostGIS extension

### 2.3 Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the entire contents of `DATABASE_SCHEMA.sql`
4. Paste into the SQL editor
5. Click **Run** to execute the schema

This will create:
- All necessary tables (teams, users, runs, territories, territory_steals)
- PostGIS geometry columns
- Row Level Security (RLS) policies
- Indexes for performance
- Triggers for automatic calculations

### 2.4 Get Your Supabase Credentials

1. Go to **Project Settings** → **API**
2. Copy the following:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)

## Step 3: Map Setup (No API Key Needed)

The app now uses a token-free default style:

- `https://demotiles.maplibre.org/style.json`

You can optionally provide your own compatible style URL via `NEXT_PUBLIC_MAP_STYLE_URL`.

## Step 4: Configure Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.local.example .env.local
   ```

2. Open `.env.local` and fill in your credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
   NEXT_PUBLIC_MAP_STYLE_URL=https://demotiles.maplibre.org/style.json
   ```

## Step 5: Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 6: Test the Application

### Create Your First Account

1. Click **Register** on the homepage
2. Fill in:
   - Username (e.g., "speedrunner")
   - Email
   - Password (min 6 characters)
3. Click **Create Account**

### Create a Team

1. After registration, you'll be redirected to onboarding
2. Click **Create New Team**
3. Enter a team name (e.g., "The Speedsters")
4. Choose a neon color for your team
5. Click **Create Team**

### Simulate Your First Run

1. You'll be redirected to the dashboard with a map
2. Click the **Simulate Run** button (bottom right)
3. Click on the map to place points (at least 3 points)
4. Make sure your last point is close to the first point to close the loop
5. Click **Complete Loop** when the status shows "Closed"
6. Your territory will appear on the map in your team's color!

### Explore Other Features

- **Team Page**: View team stats, members, and edit team settings (if you're the owner)
- **Leaderboard**: See how your team ranks against others
- **Map Dashboard**: View all territories and simulate more runs

## Troubleshooting

### "Cannot find module" errors

These are expected before running `npm install`. The TypeScript errors will resolve once dependencies are installed.

### Map not loading

- Verify `NEXT_PUBLIC_MAP_STYLE_URL` is a valid style JSON URL (or remove it to use the default)
- Check browser console for errors

### Database errors

- Verify PostGIS extension is enabled in Supabase
- Check that the SQL schema ran successfully
- Look for errors in the Supabase SQL Editor

### Authentication not working

- Verify Supabase URL and anon key are correct
- Check Supabase dashboard → Authentication → Settings
- Ensure email confirmations are disabled for testing (or check your email)

### Territories not saving

- Check browser console for errors
- Verify the polygon is closed (last point near first point)
- Ensure you're logged in and part of a team

## Database Schema Overview

### Tables

- **teams**: Stores team information and total captured area
- **users**: User profiles with role-based access (PLATFORM_ADMIN, TEAM_OWNER, TEAM_MEMBER, UNAFFILIATED)
- **runs**: GPS tracks of completed runs (LineString geometry)
- **territories**: Captured polygons with geospatial boundaries (Polygon geometry)
- **territory_steals**: Activity log for territory theft between teams

### PostGIS Functions Used

- `ST_MakePolygon`: Creates polygons from GPS paths
- `ST_Intersects`: Detects territory overlaps
- `ST_Area`: Calculates territory size in square meters
- `ST_GeomFromText`: Converts WKT to geometry
- `ST_AsText`: Converts geometry to WKT

## Architecture

### Frontend (Next.js 14)

- **App Router**: Modern Next.js routing with server/client components
- **React Map GL**: Token-free style URL integration for interactive maps
- **Framer Motion**: Smooth animations and transitions
- **Tailwind CSS**: Utility-first styling with custom dark theme

### Backend (Supabase)

- **PostgreSQL + PostGIS**: Geospatial database for polygon operations
- **Row Level Security**: Automatic data access control
- **Real-time subscriptions**: (Can be added for live territory updates)
- **Authentication**: Built-in user management

### Key Features

1. **Role-Based Access Control (RBAC)**
   - Platform Admin: Full system access
   - Team Owner: Team management, member control
   - Team Member: Run tracking, territory viewing
   - Unaffiliated: Limited access until joining a team

2. **Geospatial Operations**
   - Polygon creation from GPS coordinates
   - Closed loop detection
   - Area calculation
   - Territory intersection detection

3. **Simulate Run Feature**
   - Click-to-place points on map
   - Visual feedback for path creation
   - Automatic loop closure detection
   - Real-time polygon rendering

## Next Steps

### Enhancements You Can Add

1. **Real-time Updates**: Use Supabase real-time subscriptions to show live territory changes
2. **Territory Stealing**: Implement the intersection logic to allow teams to steal overlapping territories
3. **Mobile GPS**: Add actual GPS tracking for mobile devices
4. **Activity Feed**: Show recent captures and steals
5. **Team Chat**: Add communication between team members
6. **Achievements**: Badges for milestones (first capture, 10km², etc.)
7. **Heat Maps**: Visualize running activity density
8. **Route Planning**: Suggest optimal routes for territory expansion

## Support

For issues or questions:
- Check the Supabase logs in the dashboard
- Review browser console for client-side errors
- Verify environment variables are set correctly
- Ensure all dependencies are installed

Happy territory capturing! 🏃‍♂️🗺️
