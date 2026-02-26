from typing import List, Tuple, Optional
from shapely.geometry import Point, LineString, Polygon, shape
from shapely.ops import unary_union
from geoalchemy2.shape import to_shape, from_shape
from geoalchemy2.elements import WKTElement
import geojson


def coordinates_to_linestring(coordinates: List[Tuple[float, float]]) -> LineString:
    """Convert list of (lng, lat) tuples to Shapely LineString"""
    return LineString(coordinates)


def coordinates_to_polygon(coordinates: List[Tuple[float, float]]) -> Optional[Polygon]:
    """Convert list of (lng, lat) tuples to Shapely Polygon"""
    if len(coordinates) < 3:
        return None
    
    coords = list(coordinates)
    if coords[0] != coords[-1]:
        coords.append(coords[0])
    
    return Polygon(coords)


def is_closed_loop(coordinates: List[Tuple[float, float]], threshold_meters: float = 50) -> bool:
    """Check if the path forms a closed loop"""
    if len(coordinates) < 3:
        return False
    
    first = Point(coordinates[0])
    last = Point(coordinates[-1])
    
    distance = first.distance(last) * 111320
    
    return distance <= threshold_meters


def calculate_polygon_area(polygon: Polygon) -> float:
    """Calculate area in square meters (approximate)"""
    return polygon.area * 111320 * 111320


def calculate_linestring_length(linestring: LineString) -> float:
    """Calculate length in meters (approximate)"""
    return linestring.length * 111320


def polygon_to_wkt(polygon: Polygon) -> str:
    """Convert Shapely Polygon to WKT string"""
    return polygon.wkt


def wkt_to_polygon(wkt: str) -> Polygon:
    """Convert WKT string to Shapely Polygon"""
    from shapely import wkt as shapely_wkt
    return shapely_wkt.loads(wkt)


def geometry_to_geojson(geometry) -> dict:
    """Convert SQLAlchemy geometry to GeoJSON dict"""
    shapely_geom = to_shape(geometry)
    return geojson.Feature(geometry=shapely_geom).__geo_interface__['geometry']


def geojson_to_wkt_element(geojson_dict: dict, srid: int = 4326) -> WKTElement:
    """Convert GeoJSON dict to WKTElement for database storage"""
    shapely_geom = shape(geojson_dict)
    return WKTElement(shapely_geom.wkt, srid=srid)


def check_polygon_intersection(polygon1: Polygon, polygon2: Polygon) -> bool:
    """Check if two polygons intersect"""
    return polygon1.intersects(polygon2)


def calculate_intersection_area(polygon1: Polygon, polygon2: Polygon) -> float:
    """Calculate intersection area in square meters"""
    if not polygon1.intersects(polygon2):
        return 0.0
    
    intersection = polygon1.intersection(polygon2)
    return calculate_polygon_area(intersection)


def format_area(sq_meters: float) -> str:
    """Format area for display"""
    sq_km = sq_meters / 1_000_000
    sq_miles = sq_meters / 2_589_988
    
    if sq_km >= 1:
        return f"{sq_km:.2f} km²"
    elif sq_miles >= 0.01:
        return f"{sq_miles:.3f} mi²"
    else:
        return f"{sq_meters:.0f} m²"
