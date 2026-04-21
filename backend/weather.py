import os
import requests
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
OWM_API_KEY = os.getenv("OWM_API_KEY")

class WeatherServiceError(Exception):
    pass

def get_weather_for_destination(city: str, travel_date: str) -> dict:
    """
    Fetches the current or 5-day forecast for the assigned city via OpenWeatherMap.
    Since the free tier restricts forecast to 5 days, if the date is beyond 5 days,
    we return an error flag or a default message gracefully.
    """
    if not OWM_API_KEY or OWM_API_KEY == "your_api_key_here":
        raise WeatherServiceError("Invalid or missing API key")

    # API base URL for 5-day / 3-hour forecast
    base_url = "https://api.openweathermap.org/data/2.5/forecast"
    params = {
        "q": city,
        "appid": OWM_API_KEY,
        "units": "metric" # To get Celsius
    }

    try:
        response = requests.get(base_url, params=params, timeout=5)
    except requests.RequestException as e:
        raise WeatherServiceError(f"Network error while connecting to OWM: {e}")

    if response.status_code == 404:
        raise WeatherServiceError("City not found")
    elif response.status_code == 401:
        raise WeatherServiceError("Invalid OpenWeatherMap API key")
    elif response.status_code != 200:
        raise WeatherServiceError(f"Weather API returned status code: {response.status_code}")

    data = response.json()
    
    # We will search the 5-day forecast for the specific date.
    # OWM free forecast API gives 3-hour steps for 5 days.
    # travel_date format is assumed to be YYYY-MM-DD
    target_dt = datetime.strptime(travel_date, "%Y-%m-%d").date()
    today_dt = datetime.now().date()
    
    delta_days = (target_dt - today_dt).days
    
    # Handle dates outside 5-day window
    if delta_days < 0 or delta_days > 5:
        # Fallback to current weather if it's today or past (or just unavailable)
        return {"error": "Date out of range", "message": "Weather forecast unavailable for this date. Algorithm will use trip_type defaults."}
        
    # Find the nearest forecast reading for the target date
    target_reading = None
    for entry in data.get("list", []):
        entry_date = datetime.strptime(entry["dt_txt"], "%Y-%m-%d %H:%M:%S").date()
        if entry_date == target_dt:
            # Prefer midday reading (around 12:00:00) if available, otherwise first match
            if "12:00:00" in entry["dt_txt"]:
                target_reading = entry
                break
            elif target_reading is None:
                target_reading = entry

    if not target_reading:
        return {"error": "Date out of range", "message": "Weather forecast unavailable for this date. Algorithm will use trip_type defaults."}

    # Parse required info
    temp = target_reading["main"]["temp"]
    weather_main = target_reading["weather"][0]["main"]
    weather_desc = target_reading["weather"][0]["description"]
    humidity = target_reading["main"]["humidity"]
    wind_speed = target_reading["wind"]["speed"]
    country = data["city"]["country"]

    condition = map_weather_to_condition(weather_main, temp)

    return {
        "city": city,
        "country": country,
        "travel_date": travel_date,
        "temperature_avg": temp,
        "weather_main": weather_main,
        "weather_description": weather_desc,
        "humidity": humidity,
        "wind_speed": wind_speed,
        "weather_condition": condition
    }

def map_weather_to_condition(weather_main: str, temp: float) -> str:
    """
    Mapping rules:
    weather_main in ["Rain", "Drizzle", "Thunderstorm"] → "rainy"
    temp < 15 → "cold"
    temp > 32 → "hot"
    else → "normal"
    """
    rainy_conditions = {"Rain", "Drizzle", "Thunderstorm"}
    if weather_main in rainy_conditions:
        return "rainy"
    elif temp < 15:
        return "cold"
    elif temp > 32:
        return "hot"
    else:
        return "normal"

def get_packing_suggestions_from_weather(weather_condition: str) -> list[str]:
    """Returns human-readable suggestions based on mapped weather condition."""
    suggestions = {
        "rainy": [
            "Pack a sturdy umbrella or a high-quality rain jacket.",
            "Bring waterproof shoes or boots.",
            "Consider waterproof bags or covers for your electronics.",
            "Quick-dry clothing is highly recommended."
        ],
        "cold": [
            "Dress in layers: thermal innerwear is essential.",
            "Pack a warm winter jacket.",
            "Don't forget gloves, a warm scarf, and a beanie/hat.",
            "Thick woolen socks are a good idea."
        ],
        "hot": [
            "Light, breathable cotton or linen clothing goes a long way.",
            "Sunscreen (high SPF) and sunglasses are mandatory.",
            "A reusable water bottle is key to staying hydrated.",
            "Pack a wide-brimmed hat for sun protection."
        ],
        "normal": [
            "Weather looks comfortable! Standard packing list applies.",
            "A light jacket or sweater for evenings is always smart."
        ]
    }
    return suggestions.get(weather_condition, suggestions["normal"])
