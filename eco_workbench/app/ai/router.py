from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.copilot import ask_quant_copilot, audit_trade_idea_mentor, build_daily_briefing, check_ollama_status
from app.ai.research import search_research_notes_bm25
from app.db import get_db, sqlite_write_lock
from app.market.models import ResearchNote
from app.market.schemas import MentorAuditRequest, NoteCreate

router = APIRouter(prefix="/api/ai", tags=["Local AI Copilot & Research (CPU)"])


class AskRequest(BaseModel):
    question: str
    portfolio_id: int | None = None
    use_ollama: bool = True


@router.get("/status")
def get_ai_status():
    return check_ollama_status()


@router.get("/briefing")
def get_daily_briefing(portfolio_id: int | None = Query(default=None), db: Session = Depends(get_db)):
    return build_daily_briefing(db, portfolio_id=portfolio_id)


@router.post("/ask")
def post_ai_ask(payload: AskRequest, db: Session = Depends(get_db)):
    return ask_quant_copilot(
        db=db,
        question=payload.question,
        portfolio_id=payload.portfolio_id,
        use_ollama=payload.use_ollama,
    )


@router.post("/mentor/audit")
def post_mentor_audit(payload: MentorAuditRequest, db: Session = Depends(get_db)):
    try:
        return audit_trade_idea_mentor(
            db=db,
            ticker=payload.ticker,
            direction=payload.direction,
            capital=payload.capital,
            risk_pct=payload.risk_pct,
            entry_price=payload.entry_price,
            stop_price=payload.stop_price,
            target_price=payload.target_price,
            setup_name=payload.setup_name,
            thesis=payload.thesis,
            portfolio_id=payload.portfolio_id,
            use_ollama=payload.use_ollama,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/notes")
def get_research_notes(
    q: str = Query(default=""),
    ticker: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return {"items": search_research_notes_bm25(db, query=q, ticker=ticker, limit=limit)}


@router.post("/notes", status_code=201)
def create_research_note(payload: NoteCreate, db: Session = Depends(get_db)):
    note = ResearchNote(
        ticker=payload.ticker.strip().upper() if payload.ticker else None,
        title=payload.title.strip(),
        tags=payload.tags.strip(),
        content=payload.content.strip(),
    )
    with sqlite_write_lock:
        db.add(note)
        db.commit()
        db.refresh(note)
    return {"id": note.id, "title": note.title, "status": "created"}


@router.delete("/notes/{note_id}")
def delete_research_note(note_id: int, db: Session = Depends(get_db)):
    note = db.get(ResearchNote, note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Nota não encontrada.")
    with sqlite_write_lock:
        db.delete(note)
        db.commit()
    return {"status": "deleted", "id": note_id}
