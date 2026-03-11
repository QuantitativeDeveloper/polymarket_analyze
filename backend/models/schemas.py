from pydantic import BaseModel
from typing import List, Optional


class LeaderboardEntry(BaseModel):
    rank: str
    proxyWallet: str
    userName: str = ""
    vol: float = 0
    pnl: float = 0
    profileImage: str = ""
    xUsername: str = ""
    verifiedBadge: bool = False


class Position(BaseModel):
    proxyWallet: str = ""
    asset: str = ""
    conditionId: str = ""
    size: float = 0
    avgPrice: float = 0
    initialValue: float = 0
    currentValue: float = 0
    cashPnl: float = 0
    percentPnl: float = 0
    totalBought: float = 0
    realizedPnl: float = 0
    percentRealizedPnl: float = 0
    curPrice: float = 0
    redeemable: bool = False
    mergeable: bool = False
    title: str = ""
    slug: str = ""
    icon: str = ""
    eventId: str = ""
    eventSlug: str = ""
    outcome: str = ""
    outcomeIndex: int = 0
    oppositeOutcome: str = ""
    oppositeAsset: str = ""
    endDate: str = ""
    negativeRisk: bool = False


class TraderPosition(BaseModel):
    proxyWallet: str
    userName: str = ""
    rank: str = ""
    pnl: float = 0
    size: float = 0
    currentValue: float = 0
    cashPnl: float = 0
    percentPnl: float = 0
    avgPrice: float = 0


class AggregatedPosition(BaseModel):
    conditionId: str
    title: str
    outcome: str
    curPrice: float
    icon: str = ""
    eventSlug: str = ""
    endDate: str = ""
    holderCount: int
    totalSize: float
    totalCurrentValue: float
    avgPnlPercent: float
    traders: List[TraderPosition]
