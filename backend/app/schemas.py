from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from app.models import AppRole


class UserBase(BaseModel):
    username: str
    email: EmailStr


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class User(UserBase):
    id: UUID
    role: AppRole
    team_id: Optional[UUID] = None
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    user_id: Optional[UUID] = None


class TeamBase(BaseModel):
    name: str
    color_hex: str = Field(..., pattern=r'^#[0-9A-Fa-f]{6}$')


class TeamCreate(TeamBase):
    pass


class TeamUpdate(BaseModel):
    name: Optional[str] = None
    color_hex: Optional[str] = Field(None, pattern=r'^#[0-9A-Fa-f]{6}$')


class Team(TeamBase):
    id: UUID
    total_area_captured: float
    created_at: datetime

    class Config:
        from_attributes = True


class TeamWithStats(Team):
    member_count: int
    rank: Optional[int] = None


class Coordinate(BaseModel):
    lat: float
    lng: float


class RunCreate(BaseModel):
    coordinates: List[Coordinate]


class Run(BaseModel):
    id: UUID
    user_id: UUID
    team_id: UUID
    distance_meters: float
    start_time: datetime
    end_time: datetime

    class Config:
        from_attributes = True


class Territory(BaseModel):
    id: UUID
    team_id: UUID
    captured_by_user_id: Optional[UUID]
    run_id: UUID
    area_sq_meters: float
    is_active: bool
    captured_at: datetime

    class Config:
        from_attributes = True


class TerritoryWithGeometry(Territory):
    boundary: str
    team_color: str
