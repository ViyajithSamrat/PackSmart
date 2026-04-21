# PackSmart: Smart Travel Packing Assistant 🧳

PackSmart is an intelligent travel packing application that uses the 0/1 Knapsack Greedy Heuristic (a Design and Analysis of Algorithms concept) to auto-generate optimized packing lists. Tell it where you're going, which airline you're flying, and let the algorithm do the heavy lifting.

## 🌟 The Problem
Travelers frequently struggle to pack efficiently within strict airline baggage allowances. Existing tools are mere digital checklists that rely entirely on the user's manual input. They do not optimize item selection based on weight limits, nor do they factor in an item's priority/importance. PackSmart solves this by automatically selecting the most valuable items that fit within your cabin and checked baggage limits.

## 🧠 The Algorithm (Greedy Heuristic + 2-OPT)
PackSmart utilizes a greedy approximation algorithm for the 0/1 Knapsack Problem, followed by a 2-OPT Local Search optimization. Since true 0/1 Knapsack is NP-Hard and requires $O(n \times W)$ time, the greedy approach offers a fast, practical starting point. The algorithm sorts items by a `Value-to-Weight Ratio` and sequentially packs them. A post-processing **2-OPT SWAP** step then attempts to swap lighter packed items with heavier unpacked items to greedily maximize the remaining baggage capacity.
**Time Complexity**: $O(n \log n)$ for sorting, plus $O(k \times m)$ for 2-OPT.
**Space Complexity**: $O(n)$, making it highly efficient.

---

## 🛠️ Tech Stack
| Tier        | Technology |
|-------------|------------|
| Frontend    | React 18, Vite, Custom CSS-in-JS Architecture, Recharts |
| Backend     | FastAPI, Python 3.11, SQLAlchemy (SQLite) |
| Integrations| OpenWeatherMap API |
| Deployment  | Docker & Docker Compose |
| Export      | ReportLab (PDF Generation) |

---

## 🚀 Setup Instructions

### Pre-requisites
1. Obtain an API key from [OpenWeatherMap](https://openweathermap.org/api).
2. Create an `.env` file in the `backend/` directory:
   ```env
   OWM_API_KEY=your_api_key_here
   DATABASE_URL=sqlite:///./data/packmart.db
   ```

### Method 1: Using Docker (Recommended)
1. Ensure Docker Desktop is running.
2. Run the application:
   ```bash
   docker-compose up --build
   ```
3. Visit `http://localhost:5173` to view the app!

### Method 2: Local Development
**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # (or venv\Scripts\activate on Windows)
pip install -r requirements.txt
python seed_data.py
uvicorn main:app --reload --port 8000
```
**Frontend:**
```bash
cd frontend
npm install react-hot-toast axios react-router-dom recharts canvas-confetti tailwindcss
npm run dev
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Service health & DB status check |
| GET | `/api/v1/trips` | Fetch all user trips |
| POST | `/api/v1/trips` | Create a new trip |
| GET | `/api/v1/airlines` | Fetch airline presets containing generic weight limits |
| GET | `/api/v1/weather?city=X&date=Y`| Fetch actual forecast/history from OpenWeatherMap |
| POST | `/api/v1/pack/{trip_id}` | Run Knapsack algorithm on trip and calculate packing lists |
| GET | `/api/v1/pack/{trip_id}/result`| Retrieve the previously calculated packing lists |
| PATCH| `/api/v1/pack/{trip_id}/item/{i}`| Toggle an item manually |
| GET | `/api/v1/export/{trip_id}/pdf`| Download the packing list as a formatted PDF report |
| GET | `/api/v1/algorithm/algorithm-info`| Details on greedy heuristic complexities |
| GET | `/api/v1/algorithm/compare/{trip_id}`| Compare DP, Brute Force, and Greedy timings/optimality |

---

## 📸 Screenshots
*(Add screenshots of the Dashboard, Trip Creation, Packing Results, and Algorithm views here)*

---

## 👨‍💻 Author
Built as a semester project to demonstrate applied algorithm design.
