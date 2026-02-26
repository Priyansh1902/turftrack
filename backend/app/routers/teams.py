from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from uuid import UUID
from app.database import get_db
from app.models import Team, User, AppRole
from app.schemas import TeamCreate, TeamUpdate, Team as TeamSchema, TeamWithStats
from app.auth import get_current_user

router = APIRouter(prefix="/api/teams", tags=["teams"])


@router.post("/", response_model=TeamSchema)
def create_team(
    team_data: TeamCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.team_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already part of a team"
        )
    
    existing_team = db.query(Team).filter(Team.name == team_data.name).first()
    if existing_team:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Team name already taken"
        )
    
    new_team = Team(
        name=team_data.name,
        color_hex=team_data.color_hex
    )
    db.add(new_team)
    db.flush()
    
    current_user.team_id = new_team.id
    current_user.role = AppRole.TEAM_OWNER
    
    db.commit()
    db.refresh(new_team)
    
    return new_team


@router.get("/", response_model=List[TeamWithStats])
def get_all_teams(db: Session = Depends(get_db)):
    teams = db.query(Team).order_by(Team.total_area_captured.desc()).all()
    
    result = []
    for idx, team in enumerate(teams):
        member_count = db.query(func.count(User.id)).filter(User.team_id == team.id).scalar()
        team_dict = {
            "id": team.id,
            "name": team.name,
            "color_hex": team.color_hex,
            "total_area_captured": team.total_area_captured,
            "created_at": team.created_at,
            "member_count": member_count,
            "rank": idx + 1
        }
        result.append(TeamWithStats(**team_dict))
    
    return result


@router.get("/{team_id}", response_model=TeamSchema)
def get_team(team_id: UUID, db: Session = Depends(get_db)):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    return team


@router.put("/{team_id}", response_model=TeamSchema)
def update_team(
    team_id: UUID,
    team_data: TeamUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    
    if current_user.team_id != team_id or current_user.role != AppRole.TEAM_OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only team owners can update team settings"
        )
    
    if team_data.name:
        existing_team = db.query(Team).filter(
            Team.name == team_data.name,
            Team.id != team_id
        ).first()
        if existing_team:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Team name already taken"
            )
        team.name = team_data.name
    
    if team_data.color_hex:
        team.color_hex = team_data.color_hex
    
    db.commit()
    db.refresh(team)
    
    return team


@router.post("/{team_id}/join", response_model=TeamSchema)
def join_team(
    team_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.team_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already part of a team"
        )
    
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )
    
    current_user.team_id = team_id
    current_user.role = AppRole.TEAM_MEMBER
    
    db.commit()
    db.refresh(team)
    
    return team


@router.delete("/{team_id}/members/{user_id}")
def remove_team_member(
    team_id: UUID,
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.team_id != team_id or current_user.role != AppRole.TEAM_OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only team owners can remove members"
        )
    
    user_to_remove = db.query(User).filter(User.id == user_id).first()
    if not user_to_remove or user_to_remove.team_id != team_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found in this team"
        )
    
    if user_to_remove.role == AppRole.TEAM_OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot remove team owner"
        )
    
    user_to_remove.team_id = None
    user_to_remove.role = AppRole.UNAFFILIATED
    
    db.commit()
    
    return {"message": "User removed from team"}
