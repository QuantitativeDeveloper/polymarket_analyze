from fastapi import APIRouter
import database as db
from config import POSITION_CACHE_TTL_SECONDS
from services.polymarket_client import fetch_positions

router = APIRouter()


@router.get("/api/trader/{proxy_wallet}/positions")
async def get_trader_positions(proxy_wallet: str):
    data, fetched_at = await db.get_positions(proxy_wallet, POSITION_CACHE_TTL_SECONDS)
    if data is not None:
        return {"data": data, "fetchedAt": fetched_at, "cached": True}

    positions = await fetch_positions(proxy_wallet)
    await db.save_positions(proxy_wallet, positions)
    import time
    return {"data": positions, "fetchedAt": time.time(), "cached": False}
