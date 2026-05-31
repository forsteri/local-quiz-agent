import os
import tempfile

from fastapi.testclient import TestClient

fd, db_path = tempfile.mkstemp(prefix="local_quiz_agent_", suffix=".db")
os.close(fd)
os.unlink(db_path)
os.environ["QUIZ_DATABASE_URL"] = f"sqlite:///{db_path}"

from app.main import app  # noqa: E402


def test_quiz_api_flow() -> None:
    with TestClient(app) as client:
        certification = client.post(
            "/api/certifications",
            json={"name": "AWS Practice", "vendor": "AWS"},
        )
        assert certification.status_code == 201
        certification_id = certification.json()["id"]

        topic = client.post(
            "/api/topics",
            json={"certification_id": certification_id, "name": "IAM"},
        )
        assert topic.status_code == 201
        topic_id = topic.json()["id"]

        question = client.post(
            "/api/questions",
            json={
                "certification_id": certification_id,
                "topic_id": topic_id,
                "stem": "Which approach best supports least privilege?",
                "explanation": "Policies should grant only the required actions.",
                "choices": [
                    {"text": "Grant only required actions", "is_correct": True},
                    {"text": "Grant administrator access", "is_correct": False},
                    {"text": "Share one user account", "is_correct": False},
                    {"text": "Disable audit logging", "is_correct": False},
                ],
            },
        )
        assert question.status_code == 201
        question_body = question.json()
        assert question_body["status"] == "active"
        assert len(question_body["choices"]) == 4

        wrong_choice_id = question_body["choices"][1]["id"]
        answer = client.post(
            f"/api/questions/{question_body['id']}/answer",
            json={"selected_choice_id": wrong_choice_id},
        )
        assert answer.status_code == 200
        assert answer.json()["is_correct"] is False

        follow_up = client.post(
            "/api/ai/dummy/explanation-chat",
            json={
                "question_id": question_body["id"],
                "message": "Why is least privilege better here?",
            },
        )
        assert follow_up.status_code == 200
        assert "Dummy tutor answer" in follow_up.json()["answer"]

        history = client.get("/api/answer-history")
        assert history.status_code == 200
        assert len(history.json()) == 1

        generated = client.post(
            "/api/ai/dummy/questions",
            json={"certification_id": certification_id, "topic_id": topic_id},
        )
        assert generated.status_code == 201
        generated_body = generated.json()
        assert generated_body["status"] == "draft"
        assert generated_body["source"] == "generated"
        assert len(generated_body["choices"]) == 4

        updated = client.put(
            f"/api/questions/{generated_body['id']}",
            json={
                "stem": "Reviewed generated practice question",
                "explanation": "Reviewed explanation for the draft question.",
                "choices": [
                    {"text": "Reviewed correct choice", "is_correct": True},
                    {"text": "Reviewed distractor 1", "is_correct": False},
                    {"text": "Reviewed distractor 2", "is_correct": False},
                    {"text": "Reviewed distractor 3", "is_correct": False},
                ],
            },
        )
        assert updated.status_code == 200
        updated_body = updated.json()
        assert updated_body["stem"] == "Reviewed generated practice question"
        assert updated_body["choices"][0]["text"] == "Reviewed correct choice"

        draft_answer = client.post(
            f"/api/questions/{generated_body['id']}/answer",
            json={"selected_choice_id": updated_body["choices"][0]["id"]},
        )
        assert draft_answer.status_code == 400

        activated = client.patch(
            f"/api/questions/{generated_body['id']}/status",
            json={"status": "active"},
        )
        assert activated.status_code == 200
        assert activated.json()["status"] == "active"
