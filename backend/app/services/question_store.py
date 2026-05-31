from collections.abc import Sequence

from sqlmodel import Session, select

from app.models import Choice, Question, QuestionSource, QuestionStatus
from app.schemas import ChoiceRead, QuestionRead
from app.services.question_validation import ChoiceLike, validate_question_content


def save_question(
    session: Session,
    *,
    certification_id: int,
    topic_id: int | None,
    stem: str,
    explanation: str,
    status: QuestionStatus,
    source: QuestionSource,
    choices: Sequence[ChoiceLike],
) -> Question:
    validate_question_content(stem=stem, explanation=explanation, choices=choices)

    question = Question(
        certification_id=certification_id,
        topic_id=topic_id,
        stem=stem.strip(),
        explanation=explanation.strip(),
        status=status,
        source=source,
    )
    session.add(question)
    session.flush()

    if question.id is None:
        raise RuntimeError("Question id was not assigned.")

    for position, choice in enumerate(choices):
        session.add(
            Choice(
                question_id=question.id,
                position=position,
                text=choice.text.strip(),
                is_correct=choice.is_correct,
            )
        )

    session.commit()
    session.refresh(question)
    return question


def get_question_choices(session: Session, question_id: int) -> list[Choice]:
    return list(
        session.exec(
            select(Choice)
            .where(Choice.question_id == question_id)
            .order_by(Choice.position)
        ).all()
    )


def update_question_content(
    session: Session,
    *,
    question: Question,
    stem: str,
    explanation: str,
    choices: Sequence[ChoiceLike],
) -> Question:
    if question.id is None:
        raise RuntimeError("Question id is missing.")

    validate_question_content(stem=stem, explanation=explanation, choices=choices)

    question.stem = stem.strip()
    question.explanation = explanation.strip()

    for existing_choice in get_question_choices(session, question.id):
        session.delete(existing_choice)

    for position, choice in enumerate(choices):
        session.add(
            Choice(
                question_id=question.id,
                position=position,
                text=choice.text.strip(),
                is_correct=choice.is_correct,
            )
        )

    session.add(question)
    session.commit()
    session.refresh(question)
    return question


def question_to_read(session: Session, question: Question) -> QuestionRead:
    if question.id is None:
        raise RuntimeError("Question id is missing.")

    choices = [
        ChoiceRead(
            id=choice.id or 0,
            question_id=choice.question_id,
            position=choice.position,
            text=choice.text,
            is_correct=choice.is_correct,
        )
        for choice in get_question_choices(session, question.id)
    ]

    return QuestionRead(
        id=question.id,
        certification_id=question.certification_id,
        topic_id=question.topic_id,
        stem=question.stem,
        explanation=question.explanation,
        status=question.status,
        source=question.source,
        created_at=question.created_at,
        choices=choices,
    )
