from fastapi import APIRouter, HTTPException, Query
from backend.weather import (
    get_weather_for_destination,
    get_packing_suggestions_from_weather,
    WeatherServiceError
)

router = APIRouter()

@router.get("/")
def get_weather(
    city: str = Query(..., description="Destination city name"),
    date: str = Query(..., description="Travel date in YYYY-MM-DD")
):
    """
    Returns full weather dict + packing_suggestions list.
    Handles graceful degradation for unreachable, invalid keys, or out of range dates.
    """
    try:
        weather_data = get_weather_for_destination(city, date)
    except WeatherServiceError as e:
        err_msg = str(e)
        if "City not found" in err_msg:
            raise HTTPException(status_code=404, detail="City not found")
        else:
            raise HTTPException(status_code=500, detail="Weather service unavailable")
            
    if "error" in weather_data:
        return {
            "weather": None,
            "message": weather_data["message"],
            "packing_suggestions": []
        }
        
    condition = weather_data["weather_condition"]
    suggestions = get_packing_suggestions_from_weather(condition)

    return {
        "weather": weather_data,
        "message": "Weather forecast fetched successfully.",
        "packing_suggestions": suggestions
    }
