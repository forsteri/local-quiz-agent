import { FormEvent } from "react";
import StudyScopeSelector from "../components/StudyScopeSelector";
import type {
  AnswerHistory,
  AnswerResult,
  Certification,
  IdValue,
  Question,
  Topic,
} from "../types";

type StudyViewProps = {
  certifications: Certification[];
  topics: Topic[];
  activeQuestions: Question[];
  history: AnswerHistory[];
  selectedCertificationId: IdValue;
  selectedTopicId: IdValue;
  selectedCertificationName: string;
  practiceQuestionId: IdValue;
  selectedChoiceId: IdValue;
  practiceQuestion: Question | null;
  answerResult: AnswerResult | null;
  followUpQuestion: string;
  followUpAnswer: string;
  loading: boolean;
  chatLoading: boolean;
  onCertificationChange: (value: IdValue) => void;
  onTopicChange: (value: IdValue) => void;
  onPracticeQuestionChange: (value: IdValue) => void;
  onSelectedChoiceChange: (value: IdValue) => void;
  onAnswerSubmit: () => void;
  onFollowUpQuestionChange: (value: string) => void;
  onFollowUpSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function StudyView({
  certifications,
  topics,
  activeQuestions,
  history,
  selectedCertificationId,
  selectedTopicId,
  selectedCertificationName,
  practiceQuestionId,
  selectedChoiceId,
  practiceQuestion,
  answerResult,
  followUpQuestion,
  followUpAnswer,
  loading,
  chatLoading,
  onCertificationChange,
  onTopicChange,
  onPracticeQuestionChange,
  onSelectedChoiceChange,
  onAnswerSubmit,
  onFollowUpQuestionChange,
  onFollowUpSubmit,
}: StudyViewProps) {
  return (
    <section className="workspace-grid study-grid">
      <div className="panel">
        <StudyScopeSelector
          certifications={certifications}
          topics={topics}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          onCertificationChange={onCertificationChange}
          onTopicChange={onTopicChange}
        />
      </div>

      <div className="panel practice-panel">
        <div className="panel-heading">
          <h2>Practice</h2>
          <span>{activeQuestions.length} active</span>
        </div>

        <label>
          Question
          <select
            value={practiceQuestionId}
            onChange={(event) => {
              const value = event.currentTarget.value;
              onPracticeQuestionChange(value ? Number(value) : "");
            }}
          >
            <option value="">Select</option>
            {activeQuestions.map((question) => (
              <option key={question.id} value={question.id}>
                {question.stem.slice(0, 80)}
              </option>
            ))}
          </select>
        </label>

        {practiceQuestion ? (
          <div className="practice-box">
            <h3>{practiceQuestion.stem}</h3>
            <div className="answer-list">
              {practiceQuestion.choices.map((choice) => (
                <label className="answer-option" key={choice.id}>
                  <input
                    type="radio"
                    name="answer"
                    checked={selectedChoiceId === choice.id}
                    onChange={() => onSelectedChoiceChange(choice.id)}
                  />
                  <span>{String.fromCharCode(65 + choice.position)}</span>
                  <strong>{choice.text}</strong>
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={onAnswerSubmit}
              disabled={loading || selectedChoiceId === ""}
            >
              Check answer
            </button>
            {answerResult && (
              <>
                <div className={`result-box ${answerResult.is_correct ? "ok" : "bad"}`}>
                  <strong>{answerResult.is_correct ? "Correct" : "Incorrect"}</strong>
                  <p>{answerResult.explanation}</p>
                </div>

                <form className="follow-up-box" onSubmit={onFollowUpSubmit}>
                  <label>
                    Question about explanation
                    <textarea
                      value={followUpQuestion}
                      onChange={(event) =>
                        onFollowUpQuestionChange(event.target.value)
                      }
                      placeholder="Why is this better than the other choices?"
                      rows={3}
                      required
                    />
                  </label>
                  <button type="submit" disabled={chatLoading || !followUpQuestion.trim()}>
                    Ask tutor
                  </button>
                  {followUpAnswer && (
                    <div className="tutor-answer">
                      <strong>Dummy tutor</strong>
                      <p>{followUpAnswer}</p>
                    </div>
                  )}
                </form>
              </>
            )}
          </div>
        ) : (
          <p className="empty-state">No active question selected.</p>
        )}
      </div>

      <div className="panel panel-wide">
        <div className="panel-heading">
          <h2>Recent Attempts</h2>
          <span>{history.length} saved</span>
        </div>
        <div className="history-list">
          {history.length === 0 && <p className="empty-state">No attempts yet.</p>}
          {history.map((item) => (
            <article className="history-row" key={item.id}>
              <span className={`status-dot ${item.is_correct ? "ok" : "bad"}`} />
              <div>
                <h3>{item.question_stem}</h3>
                <p>{new Date(item.answered_at).toLocaleString()}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StudyView;
