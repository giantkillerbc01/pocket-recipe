import ipaddress
import socket
from urllib.parse import urlparse

import requests
from recipe_scrapers import scrape_html

# A real browser's headers. recipe-scrapers' own default User-Agent names
# itself ("recipe-scrapers/x.y.z"), which some sites block outright.
BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


class UnsafeURLError(Exception):
    pass


class ScrapeError(Exception):
    pass


def fetch_recipe(url: str) -> dict:
    if _is_blocked(url):
        raise UnsafeURLError()

    try:
        response = requests.get(url, headers=BROWSER_HEADERS, timeout=15)
        response.raise_for_status()
        # supported_only=False + simple_opengraph=True: fall back to generic
        # schema.org/OpenGraph parsing for the many recipe sites that aren't
        # on recipe-scrapers' explicit per-site list.
        scraper = scrape_html(
            response.text,
            org_url=url,
            supported_only=False,
            simple_opengraph=True,
        )
        return {
            "title": scraper.title(),
            "servings": _safe(scraper.yields),
            "time": _safe(scraper.total_time, suffix=" minutes"),
            "ingredients": scraper.ingredients(),
            "steps": scraper.instructions_list(),
            "sourceUrl": url,
            "image": _safe(scraper.image),
        }
    except Exception as err:
        raise ScrapeError() from err


def _is_blocked(url: str) -> bool:
    """Only public http(s) addresses are allowed. Blocks localhost, private
    network ranges, link-local, and anything that doesn't resolve."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        return True

    host = parsed.hostname
    if not host:
        return True

    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        return True

    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_reserved
            or ip.is_multicast
            or ip.is_unspecified
        ):
            return True

    return False


def _safe(fn, suffix: str = "") -> str:
    try:
        value = fn()
        return f"{value}{suffix}" if value else ""
    except Exception:
        return ""
