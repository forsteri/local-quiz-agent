from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.database import get_session
from app.models import (
    AnswerHistory,
    Certification,
    Choice,
    Question,
    QuestionSource,
    QuestionStatus,
    Topic,
)
from app.schemas import (
    AnswerResult,
    AnswerSubmit,
    QuestionCreate,
    QuestionRead,
    QuestionStatusUpdate,
    QuestionUpdate,
)
from app.services.question_store import (
    question_to_read,
    save_question,
    update_question_content,
)

router = APIRouter(prefix="/api/questions", tags=["questions"])


def ensure_question_scope(
    session: Session,
    certification_id: int,
    topic_id: int | None,
) -> None:
    certification = session.get(Certification, certification_id)
    if certification is None:
        raise HTTPException(status_code=404, detail="Certification not found.")

    if topic_id is None:
        return

    topic = session.get(Topic, topic_id)
    if topic is None:
        raise HTTPException(status_code=404, detail="Topic not found.")
    if topic.certification_id != certification_id:
        raise HTTPException(
            status_code=400,
            detail="Topic does not belong to the selected certification.",
        )


@router.post("", response_model=QuestionRead, status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    session: Session = Depends(get_session),
) -> QuestionRead:
    ensure_question_scope(session, payload.certification_id, payload.topic_id)

    try:
        question = save_question(
            session,
            certification_id=payload.certification_id,
            topic_id=payload.topic_id,
            stem=payload.stem,
            explanation=payload.explanation,
            status=payload.status,
            source=QuestionSource.MANUAL,
            choices=payload.choices,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return question_to_read(session, question)


@router.get("", response_model=list[QuestionRead])
def list_questions(
    certification_id: int | None = Query(default=None),
    topic_id: int | None = Query(default=None),
    status_filter: QuestionStatus | None = Query(default=None, alias="status"),
    session: Session = Depends(get_session),
) -> list[QuestionRead]:
    statement = select(Question).order_by(Question.created_at.desc())
    if certification_id is not None:
        statement = statement.where(Question.certification_id == certification_id)
    if topic_id is not None:
        statement = statement.where(Question.topic_id == topic_id)
    if status_filter is not None:
        statement = statement.where(Question.status == status_filter)

    questions = session.exec(statement).all()
    return [question_to_read(session, question) for question in questions]


@router.get("/{question_id}", response_model=QuestionRead)
def get_question(
    question_id: int,
    session: Session = Depends(get_session),
) -> QuestionRead:
    question = session.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")
    return question_to_read(session, question)


@router.put("/{question_id}", response_model=QuestionRead)
def update_question(
    question_id: int,
    payload: QuestionUpdate,
    session: Session = Depends(get_session),
) -> QuestionRead:
    question = session.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")

    try:
        updated_question = update_question_content(
            session,
            question=question,
            stem=payload.stem,
            explanation=payload.explanation,
            choices=payload.choices,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return question_to_read(session, updated_question)


@router.patch("/{question_id}/status", response_model=QuestionRead)
def update_question_status(
    question_id: int,
    payload: QuestionStatusUpdate,
    session: Session = Depends(get_session),
) -> QuestionRead:
    question = session.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")

    question.status = payload.status
    session.add(question)
    session.commit()
    session.refresh(question)
    return question_to_read(session, question)


@router.post("/{question_id}/answer", response_model=AnswerResult)
def answer_question(
    question_id: int,
    payload: AnswerSubmit,
    session: Session = Depends(get_session),
) -> AnswerResult:
    question = session.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")
    if question.status != QuestionStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Draft questions cannot be answered.")

    selected_choice = session.get(Choice, payload.selected_choice_id)
    if selected_choice is None or selected_choice.question_id != question_id:
        raise HTTPException(status_code=400, detail="Choice does not belong to the question.")

    choices = list(
        session.exec(select(Choice).where(Choice.question_id == question_id)).all()
    )
    correct_choice = next((choice for choice in choices if choice.is_correct), None)
    if correct_choice is None or correct_choice.id is None:
        raise HTTPException(status_code=500, detail="Question has no correct choice.")

    is_correct = selected_choice.is_correct
    history = AnswerHistory(
        question_id=question_id,
        selected_choice_id=payload.selected_choice_id,
        is_correct=is_correct,
    )
    session.add(history)
    session.commit()

    return AnswerResult(
        question_id=question_id,
        selected_choice_id=payload.selected_choice_id,
        correct_choice_id=correct_choice.id,
        is_correct=is_correct,
        explanation=question.explanation,
    )
