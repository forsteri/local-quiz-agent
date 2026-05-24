from collections.abc import Sequence
from typing import Protocol


class ChoiceLike(Protocol):
    text: str
    is_correct: bool


def validate_question_content(
    *,
    stem: str,
    explanation: str,
    choices: Sequence[ChoiceLike],
) -> None:
    if not stem.strip():
        raise ValueError("Question stem is required.")
    if not explanation.strip():
        raise ValueError("Explanation is required.")
    if len(choices) != 4:
        raise ValueError("A question must have exactly 4 choices.")

    correct_count = 0
    for choice in choices:
        if not choice.text.strip():
            raise ValueError("Choice text must not be empty.")
        if choice.is_correct:
            correct_count += 1

    if correct_count != 1:
        raise ValueError("A question must have exactly 1 correct choice.")
