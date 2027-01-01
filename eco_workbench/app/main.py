from __future__ import annotations

import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.ai.router import router as ai_router
from app.config import settings
from app.core.router import router as core_router
from app.db import db_session, init_db
from app.market.router import router as market_router
from app.market.seed import seed_initial_data
from app.workstation.router import router as workstation_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with db_session() as db:
        seed_initial_data(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    lifespan=lifespan,
)

ASSET_VERSION = str(int(time.time()))


@app.middleware("http")
async def _no_stale_static_cache(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    if path.startswith("/static/js/") or path.startswith("/static/css/") or path == "/":
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response

app.mount("/static", StaticFiles(directory=str(settings.static_dir)), name="static")
_handbook_dir = settings.base_dir.parent / "eco-workbench-handbook"
if _handbook_dir.exists():
    app.mount("/handbook", StaticFiles(directory=str(_handbook_dir), html=True), name="handbook")
templates = Jinja2Templates(directory=str(settings.templates_dir))

# Register modular routers (Core Macro preserved + Market isolated + CPU AI)
app.include_router(core_router)
app.include_router(market_router)
app.include_router(ai_router)
app.include_router(workstation_router)


@app.get("/health")
def health_check():
    return {"status": "ok", "app": settings.app_name, "version": settings.version}


@app.get("/", response_class=HTMLResponse)
def index_page(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_name": settings.app_name, "version": settings.version, "asset_v": ASSET_VERSION},
    )
