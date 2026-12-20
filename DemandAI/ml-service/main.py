from collections import defaultdict
from datetime import datetime
from statistics import mean
from typing import List
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="DemandAI Forecast Service", version="1.0.0")

class SalePoint(BaseModel):
    date: datetime
    quantity: float

class ForecastRequest(BaseModel):
    product: str
    horizon: int = Field(default=30, ge=1, le=365)
    sales: List[SalePoint]

@app.get("/")
def health():
    return {"status": "ok", "service": "DemandAI ML service"}

@app.post("/predict")
def predict(payload: ForecastRequest):
    # Simple, transparent baseline for the prototype:
    # aggregate units by month, then project the recent average monthly demand.
    monthly = defaultdict(float)
    for item in payload.sales:
        monthly[item.date.strftime("%Y-%m")] += item.quantity

    values = list(monthly.values())
    if not values:
        return {"product": payload.product, "predictedDemand": 0, "horizonDays": payload.horizon,
                "method": "monthly-average baseline", "note": "No historical observations."}

    recent = values[-3:]
    avg_monthly = mean(recent)
    estimate = max(0, round(avg_monthly * payload.horizon / 30))
    return {
        "product": payload.product,
        "predictedDemand": estimate,
        "horizonDays": payload.horizon,
        "method": "recent monthly-average baseline",
        "historicalMonths": len(values),
        "averageMonthlyUnits": round(avg_monthly, 2),
        "note": "Prototype baseline only; validate with chronological backtesting before business use."
    }
