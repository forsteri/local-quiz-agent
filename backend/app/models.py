from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class QuestionStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"


class QuestionSource(str, Enum):
    MANUAL = "manual"
    GENERATED = "generated"


class Certification(SQLModel, table=True):
    __tablename__ = "certifications"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    vendor: Optional[str] = Field(default=None, index=True)
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=utc_now)


class Topic(SQLModel, table=True):
    __tablename__ = "topics"

    id: Optional[int] = Field(default=None, primary_key=True)
    certification_id: int = Field(foreign_key="certifications.id", index=True)
    name: str = Field(index=True)
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=utc_now)


class Question(SQLModel, table=True):
    __tablename__ = "questions"

    id: Optional[int] = Field(default=None, primary_key=True)
    certification_id: int = Field(foreign_key="certifications.id", index=True)
    topic_id: Optional[int] = Field(default=None, foreign_key="topics.id", index=True)
    stem: str
    explanation: str
    status: QuestionStatus = Field(default=QuestionStatus.ACTIVE, index=True)
    source: QuestionSource = Field(default=QuestionSource.MANUAL, index=True)
    created_at: datetime = Field(default_factory=utc_now)


class Choice(SQLModel, table=True):
    __tablename__ = "choices"

    id: Optional[int] = Field(default=None, primary_key=True)
    question_id: int = Field(foreign_key="questions.id", index=True)
    position: int = Field(ge=0, le=3)
    text: str
    is_correct: bool = Field(default=False)


class AnswerHistory(SQLModel, table=True):
    __tablename__ = "answer_history"

    id: Optional[int] = Field(default=None, primary_key=True)
    question_id: int = Field(foreign_key="questions.id", index=True)
    selected_choice_id: int = Field(foreign_key="choices.id", index=True)
    is_correct: bool
    answered_at: datetime = Field(default_factory=utc_now, index=True)
