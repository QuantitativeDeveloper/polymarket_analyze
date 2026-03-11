import httpx
import asyncio
import logging
from config import LEADERBOARD_URL, POSITIONS_URL, LEADERBOARD_LIMIT, MAX_CONCURRENT_REQUESTS

logger = logging.getLogger(__name__)

HEADERS = {"User-Agent": "PolymarketAnalyze/1.0", "Accept": "application/json"}
_semaphore = asyncio.Semaphore(MAX_CONCURRENT_REQUESTS)


async def fetch_leaderboard(time_period: str = "DAY", order_by: str = "PNL") -> list:
    params = {"timePeriod": time_period, "orderBy": order_by, "limit": LEADERBOARD_LIMIT}
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(LEADERBOARD_URL, params=params, headers=HEADERS)
        resp.raise_for_status()
        return resp.json()


async def fetch_positions(proxy_wallet: str) -> list:
    async with _semaphore:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(
                POSITIONS_URL, params={"user": proxy_wallet}, headers=HEADERS
            )
            resp.raise_for_status()
            return resp.json()


async def fetch_positions_batch(wallets: list) -> dict:
    results = {}

    async def _fetch_one(wallet: str):
        try:
            data = await fetch_positions(wallet)
            results[wallet] = data
        except Exception as e:
            logger.warning(f"Failed to fetch positions for {wallet}: {e}")
            results[wallet] = []

    await asyncio.gather(*[_fetch_one(w) for w in wallets])
    return results
