from pathlib import Path

import truststore

# Trust the same certificates Windows trusts, not just requests' own bundled
# list -- needed on networks that do TLS inspection (antivirus, corporate).
truststore.inject_into_ssl()

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles

from recipe_fetch import ScrapeError, UnsafeURLError, fetch_recipe
from search import SearchConfigError, SearchLimitExceeded, brave_search

load_dotenv()

app = FastAPI()

FRONTEND_DIR = Path(__file__).parent.parent / "app"


@app.get("/api/search")
def search(q: str = Query(..., min_length=1)):
    try:
        return {"results": brave_search(q)}
    except SearchLimitExceeded:
        raise HTTPException(status_code=429, detail="Monthly search limit reached. Try again next month.")
    except SearchConfigError:
        raise HTTPException(status_code=500, detail="Search isn't set up yet. Add BRAVE_API_KEY to backend/.env")


@app.get("/api/fetch")
def fetch(url: str):
    try:
        return fetch_recipe(url)
    except UnsafeURLError:
        raise HTTPException(status_code=400, detail="That address isn't allowed")
    except ScrapeError:
        raise HTTPException(status_code=422, detail="Could not read a recipe from that page")


# Serve the frontend last, so it doesn't swallow the /api routes above.
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
