from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Optional

from pydantic import BaseModel, Field


class GeneratedChoice(BaseModel):
    text: str = Field(min_length=1)
    is_correct: bool


class GeneratedQuestion(BaseModel):
    stem: str = Field(min_length=1)
    choices: list[GeneratedChoice] = Field(min_length=4, max_length=4)
    explanation: str = Field(min_length=1)


class ExplanationAnswer(BaseModel):
    answer: str = Field(min_length=1)


class QuizAIProvider(ABC):
    @abstractmethod
    async def generate_question(
        self,
        *,
        certification_name: str,
        topic_name: Optional[str],
        prompt: Optional[str] = None,
    ) -> GeneratedQuestion:
        """Generate one original practice question."""

    @abstractmethod
    async def answer_explanation_question(
        self,
        *,
        stem: str,
        explanation: str,
        choices: list[str],
        user_question: str,
    ) -> ExplanationAnswer:
        """Answer a learner's follow-up question about an explanation."""
