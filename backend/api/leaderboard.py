from fastapi import APIRouter, Query
import database as db

router = APIRouter()


@router.get("/api/leaderboard")
async def get_leaderboard(
    timePeriod: str = Query("DAY", regex="^(DAY|WEEK|MONTH|ALL)$"),
    orderBy: str = Query("PNL", regex="^(PNL|VOL)$"),
):
    data, fetched_at = await db.get_leaderboard(timePeriod, orderBy)
    return {"data": data or [], "fetchedAt": fetched_at}
