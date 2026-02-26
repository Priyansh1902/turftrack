from sqlalchemy import Column, String, Float, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from datetime import datetime
import uuid
import enum
from app.database import Base


class AppRole(str, enum.Enum):
    PLATFORM_ADMIN = "PLATFORM_ADMIN"
    TEAM_OWNER = "TEAM_OWNER"
    TEAM_MEMBER = "TEAM_MEMBER"
    UNAFFILIATED = "UNAFFILIATED"


class Team(Base):
    __tablename__ = "teams"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False)
    color_hex = Column(String(7), nullable=False)
    total_area_captured = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    users = relationship("User", back_populates="team")
    territories = relationship("Territory", back_populates="team")
    runs = relationship("Run", back_populates="team")


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(AppRole), default=AppRole.UNAFFILIATED)
    team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    team = relationship("Team", back_populates="users")
    runs = relationship("Run", back_populates="user")
    territories = relationship("Territory", back_populates="captured_by")


class Run(Base):
    __tablename__ = "runs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    gps_path = Column(Geometry(geometry_type='LINESTRING', srid=4326), nullable=False)
    distance_meters = Column(Float, nullable=False)
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)

    user = relationship("User", back_populates="runs")
    team = relationship("Team", back_populates="runs")
    territory = relationship("Territory", back_populates="run", uselist=False)


class Territory(Base):
    __tablename__ = "territories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    captured_by_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    run_id = Column(UUID(as_uuid=True), ForeignKey("runs.id", ondelete="CASCADE"), nullable=False)
    boundary = Column(Geometry(geometry_type='POLYGON', srid=4326), nullable=False)
    area_sq_meters = Column(Float, nullable=False)
    is_active = Column(Boolean, default=True)
    captured_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    team = relationship("Team", back_populates="territories")
    captured_by = relationship("User", back_populates="territories")
    run = relationship("Run", back_populates="territory")


class TerritorySteal(Base):
    __tablename__ = "territory_steals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    new_territory_id = Column(UUID(as_uuid=True), ForeignKey("territories.id"), nullable=False)
    victim_team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id"), nullable=False)
    thief_team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id"), nullable=False)
    stolen_area_sq_meters = Column(Float, nullable=False)
    stolen_at = Column(DateTime(timezone=True), default=datetime.utcnow)
