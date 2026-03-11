import asyncio
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from services.polymarket_client import fetch_leaderboard, fetch_positions_batch
import database as db
from config import LEADERBOARD_REFRESH_MINUTES

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler()


async def refresh_leaderboard_and_positions():
    for time_period in ("DAY", "WEEK", "MONTH"):
        for order_by in ("PNL",):
            try:
                data = await fetch_leaderboard(time_period, order_by)
                await db.save_leaderboard(time_period, order_by, data)
                logger.info(f"Leaderboard refreshed: {time_period}/{order_by}, count={len(data)}")

                wallets = [e.get("proxyWallet") for e in data if e.get("proxyWallet")]
                positions_map = await fetch_positions_batch(wallets)
                for wallet, positions in positions_map.items():
                    if positions:
                        await db.save_positions(wallet, positions)
                logger.info(f"Positions refreshed for {len(positions_map)} wallets ({time_period})")
            except Exception as e:
                logger.error(f"Refresh failed for {time_period}/{order_by}: {e}")


def start_scheduler():
    scheduler.add_job(
        refresh_leaderboard_and_positions,
        "interval",
        minutes=LEADERBOARD_REFRESH_MINUTES,
        id="refresh_all",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(f"Scheduler started: refresh every {LEADERBOARD_REFRESH_MINUTES} minutes")


async def trigger_initial_refresh():
    logger.info("Triggering initial data refresh...")
    await refresh_leaderboard_and_positions()
