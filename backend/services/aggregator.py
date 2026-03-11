from collections import defaultdict
from typing import List, Tuple


def aggregate_positions(
    traders_positions: List[Tuple[str, str, str, float, list]],
    min_holders: int = 2,
) -> list:
    """
    Aggregate positions across traders by (conditionId, outcome).

    traders_positions: list of (proxyWallet, userName, rank, pnl, positions_list)
    """
    groups = defaultdict(lambda: {
        "conditionId": "",
        "title": "",
        "outcome": "",
        "curPrice": 0.0,
        "icon": "",
        "eventSlug": "",
        "endDate": "",
        "totalSize": 0.0,
        "totalCurrentValue": 0.0,
        "pnlSum": 0.0,
        "traders": [],
    })

    for wallet, user_name, rank, trader_pnl, positions in traders_positions:
        for pos in positions:
            condition_id = pos.get("conditionId", "")
            outcome = pos.get("outcome", "")
            if not condition_id or not outcome:
                continue

            size = pos.get("size", 0)
            if size <= 0:
                continue

            # Skip settled/expired markets
            if pos.get("redeemable", False):
                continue
            if pos.get("curPrice", 0) == 0 and pos.get("currentValue", 0) == 0:
                continue

            key = (condition_id, outcome)
            g = groups[key]

            if not g["conditionId"]:
                g["conditionId"] = condition_id
                g["title"] = pos.get("title", "")
                g["outcome"] = outcome
                g["curPrice"] = pos.get("curPrice", 0)
                g["icon"] = pos.get("icon", "")
                g["eventSlug"] = pos.get("eventSlug", "")
                g["endDate"] = pos.get("endDate", "")

            g["totalSize"] += size
            g["totalCurrentValue"] += pos.get("currentValue", 0)
            g["pnlSum"] += pos.get("percentPnl", 0)
            g["traders"].append({
                "proxyWallet": wallet,
                "userName": user_name,
                "rank": rank,
                "pnl": trader_pnl,
                "size": size,
                "currentValue": pos.get("currentValue", 0),
                "cashPnl": pos.get("cashPnl", 0),
                "percentPnl": pos.get("percentPnl", 0),
                "avgPrice": pos.get("avgPrice", 0),
            })

    result = []
    for (condition_id, outcome), g in groups.items():
        holder_count = len(g["traders"])
        if holder_count < min_holders:
            continue
        result.append({
            "conditionId": g["conditionId"],
            "title": g["title"],
            "outcome": g["outcome"],
            "curPrice": g["curPrice"],
            "icon": g["icon"],
            "eventSlug": g["eventSlug"],
            "endDate": g["endDate"],
            "holderCount": holder_count,
            "totalSize": round(g["totalSize"], 2),
            "totalCurrentValue": round(g["totalCurrentValue"], 2),
            "avgPnlPercent": round(g["pnlSum"] / holder_count, 2) if holder_count else 0,
            "traders": sorted(g["traders"], key=lambda t: t["currentValue"], reverse=True),
        })

    result.sort(key=lambda x: x["holderCount"], reverse=True)
    return result
