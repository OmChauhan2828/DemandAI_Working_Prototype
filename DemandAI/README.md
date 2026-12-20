# DemandAI – Working Prototype

A local full-stack prototype for sales analytics, CSV import, demand forecasting and stock alerts.

## Stack
- Frontend: React + Vite + Recharts
- Backend: Node.js + Express
- Database: MongoDB (Docker Compose)
- ML service: Python + FastAPI + scikit-learn-compatible baseline forecasting logic

## Requirements
- Node.js 20+
- Python 3.10+
- Docker Desktop (recommended, for MongoDB)

## 1. Start MongoDB
From the project root:
```bash
docker compose up -d mongodb
```
If you do not have Docker, install MongoDB locally and update `MONGO_URI` in `backend/.env`.

## 2. Start the ML service
```bash
cd ml-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## 3. Start the backend
Open another terminal:
```bash
cd backend
npm install
copy .env.example .env
npm run dev
```
On macOS/Linux, use `cp .env.example .env` instead of `copy`.

Backend: http://localhost:5000  
Health check: http://localhost:5000/api/health

## 4. Start the frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, usually http://localhost:5173.

## Demo workflow
1. Click **Load demo data** to insert sample products and sales.
2. Open **Sales Analytics** to view revenue and unit trends.
3. Open **Forecast** and select a product / horizon.
4. The backend calls the Python service and returns an illustrative forecast.
5. **Inventory** compares forecast demand with current stock.

## CSV format
Upload a CSV with these headers:
```csv
date,product,category,price,quantity,discount,region
2026-01-01,Laptop,Electronics,50000,2,5,North
2026-01-02,Mouse,Accessories,500,10,0,West
```
`date`, `product`, `price`, and `quantity` are required. Other columns are optional.

## Important prototype notes
- Demo records are synthetic sample data, not real business results.
- The forecasting service uses a simple trend/average baseline to demonstrate end-to-end integration. It is not a validated production forecasting model.
- For a proper ML submission, collect enough historical observations, create time-based train/test splits, compare baseline / Linear Regression / Random Forest, and report MAE and RMSE.
- This prototype uses MongoDB for persistence. If MongoDB is unavailable, the API returns a helpful database connection error.

## Project structure
```text
DemandAI/
  frontend/       React dashboard
  backend/        Express REST API + MongoDB models
  ml-service/     FastAPI forecast service
  docker-compose.yml
```
