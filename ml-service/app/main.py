from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health
from api.routes import forecast, anomaly, resource, dashboard, prediction

app = FastAPI(
    title="MediPredict ML Service",
    description=(
        "Intelligent hospital outpatient demand forecasting, "
        "anomaly detection, and resource optimization API."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow all origins for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(health.router, tags=["health"])
app.include_router(forecast.router)
app.include_router(anomaly.router)
app.include_router(resource.router)
app.include_router(dashboard.router)
app.include_router(prediction.router)


@app.get("/", include_in_schema=False)
async def root():
    return {
        "service": "MediPredict ML Service",
        "version": "1.0.0",
        "docs": "/docs",
    }

