from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.database import get_session
from app.models import Certification, Choice, Question, QuestionSource, QuestionStatus, Topic
from app.schemas import (
    ExplanationQuestionRequest,
    ExplanationQuestionResponse,
    GenerateQuestionRequest,
    QuestionRead,
)
from app.services.ai.dummy import DummyQuizAIProvider
from app.services.question_store import question_to_read, save_question

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post(
    "/dummy/questions",
    response_model=QuestionRead,
    status_code=status.HTTP_201_CREATED,
)
async def generate_dummy_question(
    payload: GenerateQuestionRequest,
    session: Session = Depends(get_session),
) -> QuestionRead:
    certification = session.get(Certification, payload.certification_id)
    if certification is None:
        raise HTTPException(status_code=404, detail="Certification not found.")

    topic = None
    if payload.topic_id is not None:
        topic = session.get(Topic, payload.topic_id)
        if topic is None:
            raise HTTPException(status_code=404, detail="Topic not found.")
        if topic.certification_id != payload.certification_id:
            raise HTTPException(
                status_code=400,
                detail="Topic does not belong to the selected certification.",
            )

    provider = DummyQuizAIProvider()
    generated = await provider.generate_question(
        certification_name=certification.name,
        topic_name=topic.name if topic else None,
        prompt=payload.prompt,
    )

    try:
        question = save_question(
            session,
            certification_id=payload.certification_id,
            topic_id=payload.topic_id,
            stem=generated.stem,
            explanation=generated.explanation,
            status=QuestionStatus.DRAFT,
            source=QuestionSource.GENERATED,
            choices=generated.choices,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return question_to_read(session, question)


@router.post(
    "/dummy/explanation-chat",
    response_model=ExplanationQuestionResponse,
)
async def ask_dummy_explanation_question(
    payload: ExplanationQuestionRequest,
    session: Session = Depends(get_session),
) -> ExplanationQuestionResponse:
    question = session.get(Question, payload.question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")

    choices = list(
        session.exec(
            select(Choice)
            .where(Choice.question_id == payload.question_id)
            .order_by(Choice.position)
        ).all()
    )
    correct_first = sorted(choices, key=lambda choice: not choice.is_correct)

    provider = DummyQuizAIProvider()
    answer = await provider.answer_explanation_question(
        stem=question.stem,
        explanation=question.explanation,
        choices=[choice.text for choice in correct_first],
        user_question=payload.message,
    )

    return ExplanationQuestionResponse(
        question_id=payload.question_id,
        answer=answer.answer,
    )
