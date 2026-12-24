import json
import os
import time
from pathlib import Path

import requests

BRAVE_ENDPOINT = "https://api.search.brave.com/res/v1/web/search"
COUNTER_FILE = Path(__file__).parent / "search_count.json"


class SearchLimitExceeded(Exception):
    pass


class SearchConfigError(Exception):
    pass


def brave_search(query: str, count: int = 10) -> list[dict]:
    counter = _load_counter()
    limit = int(os.environ.get("BRAVE_MONTHLY_LIMIT", "2000"))
    if counter["count"] >= limit:
        raise SearchLimitExceeded()

    api_key = os.environ.get("BRAVE_API_KEY")
    if not api_key:
        raise SearchConfigError("BRAVE_API_KEY is not set")

    response = requests.get(
        BRAVE_ENDPOINT,
        params={"q": f"{query} recipe", "count": count},
        headers={"Accept": "application/json", "X-Subscription-Token": api_key},
        timeout=10,
    )
    response.raise_for_status()

    counter["count"] += 1
    _save_counter(counter)

    results = []
    for item in response.json().get("web", {}).get("results", [])[:count]:
        meta = item.get("meta_url", {}) or {}
        thumbnail = item.get("thumbnail", {}) or {}
        results.append(
            {
                "title": item.get("title", ""),
                "url": item.get("url", ""),
                "site": meta.get("hostname", ""),
                "image": thumbnail.get("src", ""),
            }
        )
    return results


def _load_counter() -> dict:
    month_key = time.strftime("%Y-%m")
    if COUNTER_FILE.exists():
        data = json.loads(COUNTER_FILE.read_text())
        if data.get("month") == month_key:
            return data
    return {"month": month_key, "count": 0}


def _save_counter(data: dict) -> None:
    COUNTER_FILE.write_text(json.dumps(data))
