from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime
from geoalchemy2.shape import from_shape
from app.database import get_db
from app.models import Run, Territory, User, Team
from app.schemas import RunCreate, Run as RunSchema, Territory as TerritorySchema
from app.auth import get_current_user
from app.utils.geospatial import (
    coordinates_to_linestring,
    coordinates_to_polygon,
    is_closed_loop,
    calculate_polygon_area,
    calculate_linestring_length
)

router = APIRouter(prefix="/api/runs", tags=["runs"])


@router.post("/", response_model=RunSchema)
def create_run(
    run_data: RunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.team_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must be part of a team to create runs"
        )
    
    coords = [(coord.lng, coord.lat) for coord in run_data.coordinates]
    
    if len(coords) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least 2 coordinates required"
        )
    
    linestring = coordinates_to_linestring(coords)
    distance = calculate_linestring_length(linestring)
    
    now = datetime.utcnow()
    new_run = Run(
        user_id=current_user.id,
        team_id=current_user.team_id,
        gps_path=from_shape(linestring, srid=4326),
        distance_meters=distance,
        start_time=now,
        end_time=now
    )
    
    db.add(new_run)
    db.flush()
    
    if is_closed_loop(coords):
        polygon = coordinates_to_polygon(coords)
        if polygon and polygon.is_valid:
            area = calculate_polygon_area(polygon)
            
            new_territory = Territory(
                team_id=current_user.team_id,
                captured_by_user_id=current_user.id,
                run_id=new_run.id,
                boundary=from_shape(polygon, srid=4326),
                area_sq_meters=area,
                is_active=True
            )
            
            db.add(new_territory)
            
            team = db.query(Team).filter(Team.id == current_user.team_id).first()
            if team:
                total_area = db.query(func.sum(Territory.area_sq_meters)).filter(
                    Territory.team_id == current_user.team_id,
                    Territory.is_active == True
                ).scalar() or 0.0
                team.total_area_captured = total_area
    
    db.commit()
    db.refresh(new_run)
    
    return new_run


@router.get("/", response_model=List[RunSchema])
def get_runs(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    runs = db.query(Run).filter(
        Run.user_id == current_user.id
    ).offset(skip).limit(limit).all()
    
    return runs
