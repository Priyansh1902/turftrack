# Python Backend Setup Guide

## Architecture Overview

This is a **hybrid architecture**:
- **Frontend**: Next.js/React (already installed with `npm install`)
- **Backend**: Python FastAPI (this guide)

## Prerequisites

- ✅ Python 3.10+ installed
- ✅ PostgreSQL with PostGIS extension
- ✅ Virtual environment created (already done)

## Installation Steps

### 1. Activate Virtual Environment

**Windows (PowerShell):**
```powershell
.\venv\Scripts\Activate.ps1
```

**Windows (CMD):**
```cmd
venv\Scripts\activate.bat
```

### 2. Verify Dependencies (Already Installed)

All dependencies are already installed in your virtual environment:
```bash
pip list
```

You should see:
- fastapi==0.115.6
- uvicorn==0.34.0
- sqlalchemy==2.0.36
- geoalchemy2==0.15.2
- psycopg2-binary==2.9.10
- pydantic==2.10.6
- shapely==2.0.6
- And more...

### 3. Set Up Database

#### Option A: Use Supabase (Recommended for Quick Start)

1. Go to [supabase.com](https://supabase.com) and create a project
2. Enable PostGIS extension in **Database** → **Extensions**
3. Run the SQL schema from `DATABASE_SCHEMA.sql` in SQL Editor
4. Get your connection string from **Project Settings** → **Database**

#### Option B: Local PostgreSQL

1. Install PostgreSQL with PostGIS
2. Create database:
   ```sql
   CREATE DATABASE turftrack;
   \c turftrack
   CREATE EXTENSION postgis;
   ```
3. Run the schema from `DATABASE_SCHEMA.sql`

### 4. Configure Environment Variables

Create `.env` file in the `backend` folder:

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/turftrack
SECRET_KEY=your-super-secret-key-change-this-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
FRONTEND_URL=http://localhost:3000
```

**For Supabase**, your DATABASE_URL will look like:
```
postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

### 5. Start the Backend Server

**With virtual environment activated:**

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

### 6. Start the Frontend (Separate Terminal)

In a **new terminal** (without activating venv):

```bash
npm run dev
```

Frontend will be at: http://localhost:3000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login (returns JWT token)
- `GET /api/auth/me` - Get current user info

### Teams
- `GET /api/teams/` - List all teams with rankings
- `POST /api/teams/` - Create new team
- `GET /api/teams/{team_id}` - Get team details
- `PUT /api/teams/{team_id}` - Update team (owner only)
- `POST /api/teams/{team_id}/join` - Join a team
- `DELETE /api/teams/{team_id}/members/{user_id}` - Remove member (owner only)

### Runs & Territories
- `POST /api/runs/` - Create run and capture territory
- `GET /api/runs/` - Get user's runs
- `GET /api/territories/` - Get all active territories

## Testing the API

### 1. Register a User

```bash
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. Login

```bash
curl -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=test@example.com&password=password123"
```

Save the `access_token` from the response.

### 3. Create a Team

```bash
curl -X POST "http://localhost:8000/api/teams/" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "The Speedsters",
    "color_hex": "#00D9FF"
  }'
```

### 4. Create a Run (Capture Territory)

```bash
curl -X POST "http://localhost:8000/api/runs/" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "coordinates": [
      {"lat": 40.7128, "lng": -74.0060},
      {"lat": 40.7138, "lng": -74.0060},
      {"lat": 40.7138, "lng": -74.0050},
      {"lat": 40.7128, "lng": -74.0050},
      {"lat": 40.7128, "lng": -74.0060}
    ]
  }'
```

## Database Models

### User
- `id`: UUID (primary key)
- `username`: String (unique)
- `email`: String (unique)
- `hashed_password`: String
- `role`: Enum (PLATFORM_ADMIN, TEAM_OWNER, TEAM_MEMBER, UNAFFILIATED)
- `team_id`: UUID (foreign key to teams)

### Team
- `id`: UUID (primary key)
- `name`: String (unique)
- `color_hex`: String (e.g., "#00D9FF")
- `total_area_captured`: Float (in square meters)

### Run
- `id`: UUID (primary key)
- `user_id`: UUID (foreign key)
- `team_id`: UUID (foreign key)
- `gps_path`: GEOMETRY(LineString, 4326)
- `distance_meters`: Float
- `start_time`: DateTime
- `end_time`: DateTime

### Territory
- `id`: UUID (primary key)
- `team_id`: UUID (foreign key)
- `captured_by_user_id`: UUID (foreign key)
- `run_id`: UUID (foreign key)
- `boundary`: GEOMETRY(Polygon, 4326)
- `area_sq_meters`: Float
- `is_active`: Boolean

## Geospatial Operations

The backend uses **Shapely** and **GeoAlchemy2** for geospatial operations:

- **Closed Loop Detection**: Checks if first and last points are within 50 meters
- **Polygon Creation**: Converts coordinate arrays to PostGIS polygons
- **Area Calculation**: Calculates territory area in square meters
- **Intersection Detection**: Detects overlapping territories (ready for stealing mechanic)

## Troubleshooting

### Import Errors
Make sure virtual environment is activated:
```bash
.\venv\Scripts\Activate.ps1
```

### Database Connection Errors
- Verify DATABASE_URL in `.env`
- Check PostgreSQL is running
- Ensure PostGIS extension is enabled

### CORS Errors
The backend is configured to allow requests from `http://localhost:3000`. If you change the frontend port, update `FRONTEND_URL` in `.env`.

### Port Already in Use
If port 8000 is busy, use a different port:
```bash
uvicorn app.main:app --reload --port 8001
```

## Development Workflow

1. **Activate venv** (once per terminal session)
2. **Start backend**: `cd backend && uvicorn app.main:app --reload`
3. **Start frontend** (new terminal): `npm run dev`
4. **Access**:
   - Frontend: http://localhost:3000
   - API Docs: http://localhost:8000/docs

## Next Steps

- ✅ Virtual environment created
- ✅ Dependencies installed
- ⏳ Configure `.env` file
- ⏳ Set up PostgreSQL database
- ⏳ Run database migrations
- ⏳ Start backend server
- ⏳ Test API endpoints
- ⏳ Connect frontend to backend

Happy coding! 🚀
