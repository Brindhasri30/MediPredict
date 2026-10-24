# MediPredict

> **Intelligent Hospital Outpatient Demand Forecasting, Anomaly Detection & Resource Optimization**

MediPredict is an AI-powered platform that helps hospitals anticipate outpatient visit volumes,
detect anomalous demand patterns early, and make data-driven resource allocation decisions —
before patient flow peaks happen.

---

## Project Purpose

Hospitals routinely struggle with unpredictable fluctuations in outpatient demand.
MediPredict addresses this by combining:

- 📈 **Demand Forecasting** — time-series ML models predict future outpatient volumes based on historical data.
- 🚨 **Anomaly Detection** — statistical and ML-based methods flag unusual deviations in patient flow.
- ⚙️ **Resource Optimization** — recommendations for staff scheduling and bed allocation derived from forecasts.

---

## Folder Structure

```
MediPredict/
├── frontend/          # React + TypeScript + Vite + Tailwind CSS + shadcn/ui
├── backend/           # Java 21 + Spring Boot 3 + Spring Web + JPA + PostgreSQL
├── ml-service/        # Python + FastAPI + pandas + numpy + scikit-learn
├── dataset/           # Raw and processed hospital data (not committed to VCS)
└── README.md
```

---

## Technologies

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 3, shadcn/ui, lucide-react |
| **Backend** | Java 21, Spring Boot 3.3, Spring Web, Spring Data JPA, PostgreSQL, Lombok, Maven |
| **ML Service** | Python 3.10+, FastAPI, Uvicorn, pandas, numpy, scikit-learn, pydantic-settings |

---

## How to Run

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | >= 20 |
| Java | 21 (LTS) |
| Maven | >= 3.9 |
| Python | >= 3.10 |
| PostgreSQL | >= 15 (optional for initial startup) |

---

### 1 · Frontend

```bash
cd frontend
npm install          # first time only
npm run dev
```

Opens at **http://localhost:5173**

> Build for production: `npm run build`

---

### 2 · Backend (Spring Boot)

```bash
cd backend
mvn spring-boot:run
```

Starts on **http://localhost:8080**

Health check: `GET http://localhost:8080/api/health`

> **PostgreSQL**: Datasource is disabled by default so the service starts without a database.
> To enable it, edit `src/main/resources/application.yml` — uncomment the `datasource` and `jpa` blocks
> and fill in your PostgreSQL credentials.

> Build without running: `mvn package -DskipTests`

---

### 3 · ML Service (FastAPI)

```bash
cd ml-service

# Create and activate a virtual environment (recommended)
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS / Linux

pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

#use this
#.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 0.0.0.0 --port 8000
```

Starts on **http://localhost:8000**

| Endpoint | Description |
|---|---|
| `GET /health` | Service health check |
| `GET /docs` | Interactive Swagger UI |
| `GET /redoc` | ReDoc API documentation |

---

## Service Ports

| Service | Port |
|---|---|
| Frontend | 5173 |
| Backend API | 8080 |
| ML Service | 8000 |
| PostgreSQL | 5432 |

---

## Development Status

> 🚧 This is the initial scaffold. No ML models have been implemented yet.

---

## License

MIT
