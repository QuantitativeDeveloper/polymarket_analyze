import aiosqlite
import json
import time
from config import DB_PATH

async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS leaderboard_snapshot (
                time_period TEXT NOT NULL,
                order_by TEXT NOT NULL,
                fetched_at REAL NOT NULL,
                data TEXT NOT NULL,
                PRIMARY KEY (time_period, order_by)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS position_cache (
                proxy_wallet TEXT PRIMARY KEY,
                fetched_at REAL NOT NULL,
                data TEXT NOT NULL
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS aggregation_cache (
                time_period TEXT NOT NULL,
                order_by TEXT NOT NULL,
                computed_at REAL NOT NULL,
                data TEXT NOT NULL,
                PRIMARY KEY (time_period, order_by)
            )
        """)
        await db.commit()


async def save_leaderboard(time_period: str, order_by: str, data: list):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT OR REPLACE INTO leaderboard_snapshot VALUES (?, ?, ?, ?)",
            (time_period, order_by, time.time(), json.dumps(data)),
        )
        await db.commit()


async def get_leaderboard(time_period: str, order_by: str):
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "SELECT data, fetched_at FROM leaderboard_snapshot WHERE time_period=? AND order_by=?",
            (time_period, order_by),
        )
        row = await cursor.fetchone()
        if row:
            return json.loads(row[0]), row[1]
        return None, None


async def save_positions(proxy_wallet: str, data: list):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT OR REPLACE INTO position_cache VALUES (?, ?, ?)",
            (proxy_wallet, time.time(), json.dumps(data)),
        )
        await db.commit()


async def get_positions(proxy_wallet: str, ttl: float):
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "SELECT data, fetched_at FROM position_cache WHERE proxy_wallet=?",
            (proxy_wallet,),
        )
        row = await cursor.fetchone()
        if row and (time.time() - row[1]) < ttl:
            return json.loads(row[0]), row[1]
        return None, None


async def save_aggregation(time_period: str, order_by: str, data: list):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT OR REPLACE INTO aggregation_cache VALUES (?, ?, ?, ?)",
            (time_period, order_by, time.time(), json.dumps(data)),
        )
        await db.commit()


async def get_aggregation(time_period: str, order_by: str):
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "SELECT data, computed_at FROM aggregation_cache WHERE time_period=? AND order_by=?",
            (time_period, order_by),
        )
        row = await cursor.fetchone()
        if row:
            return json.loads(row[0]), row[1]
        return None, None


async def get_all_cached_positions():
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute("SELECT proxy_wallet, data, fetched_at FROM position_cache")
        rows = await cursor.fetchall()
        return [(r[0], json.loads(r[1]), r[2]) for r in rows]
