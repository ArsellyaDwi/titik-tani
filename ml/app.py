from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional

from predict import predict_price


app = FastAPI(
    title="TitikTani ML API",
    version="1.0.0"
)


class HistoryItem(BaseModel):
    date: Optional[str] = None
    recorded_date: Optional[str] = None
    price: float


class PredictionRequest(BaseModel):
    commodityId: str
    horizon: int
    history: List[HistoryItem]


@app.get("/")
def root():
    return {
        "success": True,
        "service": "TitikTani ML API",
        "algorithm": "RandomForestRegressor"
    }


@app.get("/health")
def health():
    return {
        "success": True,
        "status": "healthy"
    }


@app.post("/predict")
def predict(request: PredictionRequest):

    if request.horizon not in [3, 6, 8]:
        raise HTTPException(
            status_code=400,
            detail="Horizon hanya boleh 3, 6, atau 8 hari."
        )

    try:

        history = [
            item.model_dump()
            for item in request.history
        ]

        result = predict_price(
            commodity_id=request.commodityId,
            history=history,
            horizon=request.horizon
        )

        return {
            "success": True,
            **result
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )