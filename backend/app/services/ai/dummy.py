from __future__ import annotations

from typing import Optional

from app.services.ai.base import (
    ExplanationAnswer,
    GeneratedChoice,
    GeneratedQuestion,
    QuizAIProvider,
)


class DummyQuizAIProvider(QuizAIProvider):
    async def generate_question(
        self,
        *,
        certification_name: str,
        topic_name: Optional[str],
        prompt: Optional[str] = None,
    ) -> GeneratedQuestion:
        topic_label = topic_name or "core cloud concepts"
        prompt_hint = f" Focus area: {prompt.strip()}" if prompt and prompt.strip() else ""

        return GeneratedQuestion(
            stem=(
                f"For {certification_name}, which option best reflects a sound "
                f"study-practice approach for {topic_label}?{prompt_hint}"
            ),
            choices=[
                GeneratedChoice(
                    text=(
                        "Build a small scenario, identify the requirement, "
                        "and choose the service behavior that satisfies it."
                    ),
                    is_correct=True,
                ),
                GeneratedChoice(
                    text="Memorize isolated keywords without checking when they apply.",
                    is_correct=False,
                ),
                GeneratedChoice(
                    text="Assume the newest service is always the correct answer.",
                    is_correct=False,
                ),
                GeneratedChoice(
                    text="Pick the option with the longest description.",
                    is_correct=False,
                ),
            ],
            explanation=(
                "Original practice questions should test concept application. "
                "A scenario-based approach helps connect requirements to service behavior "
                "without relying on real exam dumps."
            ),
        )

    async def answer_explanation_question(
        self,
        *,
        stem: str,
        explanation: str,
        choices: list[str],
        user_question: str,
    ) -> ExplanationAnswer:
        question = user_question.strip()
        if not question:
            question = "What should I learn from this explanation?"

        correct_choice = choices[0] if choices else "the best matching option"
        return ExplanationAnswer(
            answer=(
                "Dummy tutor answer: focus on the requirement in the stem, then map it "
                f"to the reason in the explanation. Here, the key takeaway is: {explanation} "
                f"Your follow-up was '{question}'. A useful next check is to ask why "
                f"'{correct_choice}' satisfies the scenario better than the distractors."
            )
        )
