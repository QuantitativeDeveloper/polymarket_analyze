import asyncio
import logging
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import database as db
from scheduler import start_scheduler, trigger_initial_refresh
from api.leaderboard import router as leaderboard_router
from api.positions import router as positions_router
from api.aggregation import router as aggregation_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

_start_time = time.time()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.init_db()
    start_scheduler()
    asyncio.create_task(trigger_initial_refresh())
    yield


app = FastAPI(title="Polymarket Trader Observer", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(leaderboard_router)
app.include_router(positions_router)
app.include_router(aggregation_router)


@app.get("/api/status")
async def status():
    return {"uptime": round(time.time() - _start_time), "status": "ok"}


@app.post("/api/refresh")
async def manual_refresh():
    asyncio.create_task(trigger_initial_refresh())
    return {"message": "Refresh triggered"}
