from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from geoalchemy2.functions import ST_AsText
from app.database import get_db
from app.models import Territory, Team
from app.schemas import TerritoryWithGeometry

router = APIRouter(prefix="/api/territories", tags=["territories"])


@router.get("/", response_model=List[TerritoryWithGeometry])
def get_all_territories(db: Session = Depends(get_db)):
    territories = db.query(
        Territory,
        ST_AsText(Territory.boundary).label('boundary_wkt'),
        Team.color_hex
    ).join(Team).filter(Territory.is_active == True).all()
    
    result = []
    for territory, boundary_wkt, color_hex in territories:
        territory_dict = {
            "id": territory.id,
            "team_id": territory.team_id,
            "captured_by_user_id": territory.captured_by_user_id,
            "run_id": territory.run_id,
            "area_sq_meters": territory.area_sq_meters,
            "is_active": territory.is_active,
            "captured_at": territory.captured_at,
            "boundary": boundary_wkt,
            "team_color": color_hex
        }
        result.append(TerritoryWithGeometry(**territory_dict))
    
    return result
