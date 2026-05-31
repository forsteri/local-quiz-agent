from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlmodel import Field, SQLModel

from app.models import QuestionSource, QuestionStatus


class CertificationCreate(SQLModel):
    name: str = Field(min_length=1)
    vendor: Optional[str] = None
    description: Optional[str] = None


class CertificationRead(CertificationCreate):
    id: int
    created_at: datetime


class TopicCreate(SQLModel):
    certification_id: int
    name: str = Field(min_length=1)
    description: Optional[str] = None


class TopicRead(TopicCreate):
    id: int
    created_at: datetime


class ChoiceCreate(SQLModel):
    text: str = Field(min_length=1)
    is_correct: bool = False


class ChoiceRead(ChoiceCreate):
    id: int
    question_id: int
    position: int


class QuestionCreate(SQLModel):
    certification_id: int
    topic_id: Optional[int] = None
    stem: str = Field(min_length=1)
    explanation: str = Field(min_length=1)
    status: QuestionStatus = QuestionStatus.ACTIVE
    choices: list[ChoiceCreate] = Field(default_factory=list)


class QuestionUpdate(SQLModel):
    stem: str = Field(min_length=1)
    explanation: str = Field(min_length=1)
    choices: list[ChoiceCreate] = Field(default_factory=list)


class QuestionRead(SQLModel):
    id: int
    certification_id: int
    topic_id: Optional[int]
    stem: str
    explanation: str
    status: QuestionStatus
    source: QuestionSource
    created_at: datetime
    choices: list[ChoiceRead] = Field(default_factory=list)


class QuestionStatusUpdate(SQLModel):
    status: QuestionStatus


class AnswerSubmit(SQLModel):
    selected_choice_id: int


class AnswerResult(SQLModel):
    question_id: int
    selected_choice_id: int
    correct_choice_id: int
    is_correct: bool
    explanation: str


class AnswerHistoryRead(SQLModel):
    id: int
    question_id: int
    question_stem: str
    selected_choice_id: int
    is_correct: bool
    answered_at: datetime


class GenerateQuestionRequest(SQLModel):
    certification_id: int
    topic_id: Optional[int] = None
    prompt: Optional[str] = None


class ExplanationQuestionRequest(SQLModel):
    question_id: int
    message: str = Field(min_length=1)


class ExplanationQuestionResponse(SQLModel):
    question_id: int
    answer: str
