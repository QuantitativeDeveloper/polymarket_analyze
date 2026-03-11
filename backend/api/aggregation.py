from fastapi import APIRouter, Query
import database as db
from services.aggregator import aggregate_positions

router = APIRouter()


@router.get("/api/aggregation")
async def get_aggregation(
    timePeriod: str = Query("DAY", regex="^(DAY|WEEK|MONTH|ALL)$"),
    orderBy: str = Query("PNL", regex="^(PNL|VOL)$"),
    minHolders: int = Query(2, ge=1),
):
    leaderboard_data, lb_fetched = await db.get_leaderboard(timePeriod, orderBy)
    if not leaderboard_data:
        return {"data": [], "fetchedAt": None}

    wallet_info = {}
    for entry in leaderboard_data:
        wallet = entry.get("proxyWallet", "")
        wallet_info[wallet] = {
            "userName": entry.get("userName", ""),
            "rank": entry.get("rank", ""),
            "pnl": entry.get("pnl", 0),
        }

    all_cached = await db.get_all_cached_positions()
    cached_map = {wallet: (data, ts) for wallet, data, ts in all_cached}

    traders_positions = []
    for wallet, info in wallet_info.items():
        pos_data = cached_map.get(wallet)
        if pos_data:
            traders_positions.append((
                wallet,
                info["userName"],
                info["rank"],
                info["pnl"],
                pos_data[0],
            ))

    result = aggregate_positions(traders_positions, min_holders=minHolders)
    return {"data": result, "fetchedAt": lb_fetched, "traderCount": len(traders_positions)}
