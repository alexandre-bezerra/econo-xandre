from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.market.models import ResearchNote

_TOKEN_RE = re.compile(r"[a-zA-Z0-9À-ÿ_.\-^=]+")


def _tokenize(text: str) -> list[str]:
    return [t.lower() for t in _TOKEN_RE.findall(text or "") if len(t) >= 2]


def search_research_notes_bm25(
    db: Session,
    query: str,
    ticker: str | None = None,
    limit: int = 10,
) -> list[dict[str, Any]]:
    """
    Lightweight pure-Python BM25 search over local research notes (0 MB GPU, <2ms on CPU).
    """
    stmt = select(ResearchNote)
    if ticker:
        stmt = stmt.where(ResearchNote.ticker == ticker.strip().upper())
    notes = db.execute(stmt.order_by(ResearchNote.updated_at.desc())).scalars().all()
    if not notes:
        return []

    q_tokens = _tokenize(query)
    if not q_tokens:
        return [
            {
                "id": n.id,
                "ticker": n.ticker,
                "title": n.title,
                "tags": n.tags,
                "content": n.content,
                "score": 1.0,
                "updated_at": n.updated_at.isoformat() if n.updated_at else None,
            }
            for n in notes[:limit]
        ]

    docs = [_tokenize(f"{n.ticker or ''} {n.title} {n.tags} {n.content}") for n in notes]
    N = len(docs)
    avgdl = sum(len(d) for d in docs) / max(N, 1)
    df = Counter()
    for d in docs:
        for term in set(d):
            df[term] += 1

    k1, b = 1.5, 0.75
    scored = []
    for note, doc in zip(notes, docs):
        tf = Counter(doc)
        dl = len(doc)
        score = 0.0
        for term in q_tokens:
            if term not in tf:
                continue
            idf = math.log(1.0 + (N - df[term] + 0.5) / (df[term] + 0.5))
            num = tf[term] * (k1 + 1.0)
            den = tf[term] + k1 * (1.0 - b + b * dl / max(avgdl, 1.0))
            score += idf * (num / den)
        if score > 0:
            scored.append((score, note))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [
        {
            "id": n.id,
            "ticker": n.ticker,
            "title": n.title,
            "tags": n.tags,
            "content": n.content,
            "score": round(sc, 4),
            "updated_at": n.updated_at.isoformat() if n.updated_at else None,
        }
        for sc, n in scored[:limit]
    ]
