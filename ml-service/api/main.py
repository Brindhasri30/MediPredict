from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import forecast, anomaly, resource, dashboard, prediction, explain

app = FastAPI(
    title="MediPredict ML Service",
    description="Intelligent Hospital Outpatient Demand Forecasting, Anomaly Detection, and Resource Optimization API",
    version="1.0.0",
    docs_url="/docs",
    openapi_url="/openapi.json"
)

# Enable CORS for frontend applications (React on port 5173 / 3000)
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["root"])
async def root():
    return {
        "status": "UP",
        "service": "MediPredict ML Service",
        "message": "ML Service is running.",
        "docs": "http://localhost:8000/docs",
        "frontendUrl": "http://localhost:5173"
    }


@app.get("/health", tags=["health"])
async def health_check():
    return {
        "status": "UP",
        "service": "MediPredict ML Service"
    }


# Include APIRouters
app.include_router(forecast.router)
app.include_router(anomaly.router)
app.include_router(resource.router)
app.include_router(dashboard.router)
app.include_router(prediction.router)
app.include_router(explain.router)



if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000, reload=True)
