const BASE = "";

export async function fetchLeaderboard(timePeriod: string, orderBy: string) {
  const res = await fetch(
    `${BASE}/api/leaderboard?timePeriod=${timePeriod}&orderBy=${orderBy}`
  );
  return res.json();
}

export async function fetchPositions(proxyWallet: string) {
  const res = await fetch(`${BASE}/api/trader/${proxyWallet}/positions`);
  return res.json();
}

export async function fetchAggregation(
  timePeriod: string,
  orderBy: string,
  minHolders: number
) {
  const res = await fetch(
    `${BASE}/api/aggregation?timePeriod=${timePeriod}&orderBy=${orderBy}&minHolders=${minHolders}`
  );
  return res.json();
}

export async function triggerRefresh() {
  const res = await fetch(`${BASE}/api/refresh`, { method: "POST" });
  return res.json();
}

export async function fetchStatus() {
  const res = await fetch(`${BASE}/api/status`);
  return res.json();
}
