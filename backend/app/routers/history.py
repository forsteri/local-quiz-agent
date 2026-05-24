from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select

from app.database import get_session
from app.models import AnswerHistory, Question
from app.schemas import AnswerHistoryRead

router = APIRouter(prefix="/api/answer-history", tags=["answer-history"])


@router.get("", response_model=list[AnswerHistoryRead])
def list_answer_history(
    limit: int = Query(default=20, ge=1, le=200),
    session: Session = Depends(get_session),
) -> list[AnswerHistoryRead]:
    rows = session.exec(
        select(AnswerHistory).order_by(AnswerHistory.answered_at.desc()).limit(limit)
    ).all()

    history: list[AnswerHistoryRead] = []
    for row in rows:
        question = session.get(Question, row.question_id)
        history.append(
            AnswerHistoryRead(
                id=row.id or 0,
                question_id=row.question_id,
                question_stem=question.stem if question else "(deleted question)",
                selected_choice_id=row.selected_choice_id,
                is_correct=row.is_correct,
                answered_at=row.answered_at,
            )
        )
    return history
