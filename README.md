# TurfTrack 🏃‍♂️🗺️

A real-world turf war for runners. Track runs via GPS, capture territory by completing closed loops, and compete with rival teams to dominate the map.

## 🎮 Game Concept

- **Run & Capture**: Complete a closed GPS loop to claim that polygon as your team's territory
- **Turf Wars**: Rival teams can steal territory by running paths that intersect existing zones
- **Team Competition**: Compete on global leaderboards based on total territory captured

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (React), TypeScript, Tailwind CSS
- **Animations**: Framer Motion
- **Mapping**: React Map GL (token-free style via MapLibre demo tiles)
- **Backend**: Supabase (PostgreSQL + PostGIS)
- **Icons**: Lucide React

## 📁 Project Structure

```
turftrack/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── register/
│   │   └── onboarding/
│   ├── dashboard/
│   ├── team/
│   ├── leaderboard/
│   └── layout.tsx
├── components/
│   ├── auth/
│   ├── map/
│   ├── team/
│   └── ui/
├── lib/
│   ├── supabase/
│   ├── mapbox/
│   └── utils/
├── types/
└── public/
```

## 🚀 Getting Started

### Prerequisites

1. **Supabase Account**: Create a project at [supabase.com](https://supabase.com)

### Database Setup

1. In your Supabase project, go to the SQL Editor
2. Run the `DATABASE_SCHEMA.sql` file to set up all tables, indexes, and RLS policies
3. Ensure PostGIS extension is enabled

### Environment Variables

1. Copy `.env.local.example` to `.env.local`
2. Fill in your credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   NEXT_PUBLIC_MAP_STYLE_URL=https://demotiles.maplibre.org/style.json
   ```

`NEXT_PUBLIC_MAP_STYLE_URL` is optional. If omitted, the app uses the same default style above.

### Installation

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## 🎨 Design System

- **Theme**: Aggressive, sporty dark mode
- **Background**: Deep carbon (#0F172A)
- **UI Style**: Glassmorphism with blurred transparent panels
- **Accents**: Neon colors (blue, pink, green, purple, yellow)
- **Typography**: Bold, geometric sans-serif

## 👥 Role-Based Access Control

1. **Platform Admin**: Oversee all teams, manage users, moderate disputes
2. **Team Owner (Captain)**: Create team, invite/kick members, customize team color
3. **Team Member**: View map, track runs, contribute to team points
4. **Unaffiliated**: New users before joining/creating a team

## 🗺️ Key Features

### Interactive Map Dashboard
- Full-screen interactive map (no API key required)
- Semi-transparent neon polygons for territories
- Real-time territory updates

### Simulate Run (Web Testing)
- Click points on the map to draw a route
- Complete the loop to calculate polygon
- Automatic territory capture and rendering

### Team Management
- Create or join teams
- Customize team colors
- View team statistics and rankings
- Manage team members (for Team Owners)

### Leaderboard
- Global rankings by total territory area
- Team statistics and active member counts

## 📊 Database Schema

The app uses PostgreSQL with PostGIS for geospatial operations:

- **teams**: Team information and total captured area
- **users**: User profiles with role-based access
- **runs**: GPS tracks of completed runs
- **territories**: Captured polygons with geospatial boundaries
- **territory_steals**: Activity log for territory theft

PostGIS functions used:
- `ST_MakePolygon`: Create polygons from GPS paths
- `ST_Intersects`: Detect territory overlaps
- `ST_Area`: Calculate territory size
- `ST_Difference`: Calculate stolen portions

## 🔒 Security

- Row Level Security (RLS) policies on all tables
- Supabase Auth integration
- Role-based access control
- Secure API routes

## 📝 License

MIT
