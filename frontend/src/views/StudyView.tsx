import { FormEvent, useState } from "react";
import DraftReviewPanel from "../components/DraftReviewPanel";
import StudyScopeSelector from "../components/StudyScopeSelector";
import type {
  AnswerHistory,
  AnswerResult,
  Certification,
  IdValue,
  Question,
  QuestionContentInput,
  Topic,
} from "../types";

type StudyMode = "review" | "practice" | "history";

type StudyViewProps = {
  certifications: Certification[];
  topics: Topic[];
  draftQuestions: Question[];
  activeQuestions: Question[];
  history: AnswerHistory[];
  selectedCertificationId: IdValue;
  selectedTopicId: IdValue;
  selectedCertificationName: string;
  selectedTopicName: string;
  currentQuestionNumber: number;
  totalActiveQuestions: number;
  accuracyRate: number | null;
  reviewCount: number;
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
  onQuestionUpdate: (questionId: number, payload: QuestionContentInput) => Promise<void>;
  onActivateQuestion: (question: Question) => void;
  onAskExplanationQuestion: (questionId: number, message: string) => Promise<string>;
  onPracticeQuestionChange: (value: IdValue) => void;
  onSelectedChoiceChange: (value: IdValue) => void;
  onAnswerSubmit: () => void;
  onNextQuestion: () => void;
  onRetryQuestion: () => void;
  onAddToReview: (question: Question) => void;
  onEditQuestion: (question: Question) => void;
  onFollowUpQuestionChange: (value: string) => void;
  onFollowUpSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isCurrentQuestionInReview: boolean;
};

function StudyView({
  certifications,
  topics,
  draftQuestions,
  activeQuestions,
  history,
  selectedCertificationId,
  selectedTopicId,
  selectedCertificationName,
  selectedTopicName,
  currentQuestionNumber,
  totalActiveQuestions,
  accuracyRate,
  reviewCount,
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
  onQuestionUpdate,
  onActivateQuestion,
  onAskExplanationQuestion,
  onPracticeQuestionChange,
  onSelectedChoiceChange,
  onAnswerSubmit,
  onNextQuestion,
  onRetryQuestion,
  onAddToReview,
  onEditQuestion,
  onFollowUpQuestionChange,
  onFollowUpSubmit,
  isCurrentQuestionInReview,
}: StudyViewProps) {
  const [studyMode, setStudyMode] = useState<StudyMode>("review");

  const getAnswerOptionClass = (choiceId: number) => {
    const classes = ["answer-option"];
    if (!answerResult) {
      return classes.join(" ");
    }

    classes.push("with-result");
    if (choiceId === answerResult.correct_choice_id) {
      classes.push("correct-choice");
    }
    if (
      choiceId === answerResult.selected_choice_id &&
      choiceId !== answerResult.correct_choice_id
    ) {
      classes.push("wrong-choice");
    }
    if (choiceId === answerResult.selected_choice_id) {
      classes.push("selected-choice");
    }
    return classes.join(" ");
  };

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

      <div className="panel study-main-panel">
        <div className="panel-heading">
          <h2>学習</h2>
          <span>下書き {draftQuestions.length}件 / 有効 {activeQuestions.length}問</span>
        </div>

        <nav className="sub-tabs" aria-label="学習モード">
          <button
            type="button"
            className={studyMode === "review" ? "active" : ""}
            onClick={() => setStudyMode("review")}
          >
            レビュー
          </button>
          <button
            type="button"
            className={studyMode === "practice" ? "active" : ""}
            onClick={() => setStudyMode("practice")}
          >
            演習
          </button>
          <button
            type="button"
            className={studyMode === "history" ? "active" : ""}
            onClick={() => setStudyMode("history")}
          >
            履歴
          </button>
        </nav>

        <div className="study-context">
          <span>資格: {selectedCertificationName}</span>
          <span>トピック: {selectedTopicName}</span>
          <span>
            問題: {currentQuestionNumber || "-"} / {totalActiveQuestions}
          </span>
          <span>正答率: {accuracyRate === null ? "未集計" : `${accuracyRate}%`}</span>
          <span>復習: {reviewCount}問</span>
        </div>

        {studyMode === "review" && (
          <DraftReviewPanel
            draftQuestions={draftQuestions}
            loading={loading}
            onQuestionUpdate={onQuestionUpdate}
            onActivateQuestion={onActivateQuestion}
            onAskExplanationQuestion={onAskExplanationQuestion}
          />
        )}

        {studyMode === "practice" && (
          <div className="practice-box">
            <div className="panel-heading compact-heading">
              <h2>演習</h2>
              <span>有効 {activeQuestions.length}問</span>
            </div>

            <label>
              問題
              <select
                value={practiceQuestionId}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  onPracticeQuestionChange(value ? Number(value) : "");
                }}
              >
                <option value="">選択してください</option>
                {activeQuestions.map((question) => (
                  <option key={question.id} value={question.id}>
                    {question.stem.slice(0, 80)}
                  </option>
                ))}
              </select>
            </label>

            {practiceQuestion ? (
              <>
                <h3>{practiceQuestion.stem}</h3>
                <div className="answer-list">
                  {practiceQuestion.choices.map((choice) => (
                    <label className={getAnswerOptionClass(choice.id)} key={choice.id}>
                      <input
                        type="radio"
                        name="answer"
                        checked={selectedChoiceId === choice.id}
                        disabled={answerResult !== null}
                        onChange={() => onSelectedChoiceChange(choice.id)}
                      />
                      <span>{String.fromCharCode(65 + choice.position)}</span>
                      <strong>{choice.text}</strong>
                      {answerResult && choice.id === answerResult.correct_choice_id && (
                        <em className="choice-result-label">正解</em>
                      )}
                      {answerResult &&
                        choice.id === answerResult.selected_choice_id &&
                        choice.id !== answerResult.correct_choice_id && (
                          <em className="choice-result-label wrong">あなたの解答</em>
                        )}
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onAnswerSubmit}
                  disabled={loading || selectedChoiceId === ""}
                >
                  採点する
                </button>
                {answerResult && (
                  <>
                    <div className={`result-box ${answerResult.is_correct ? "ok" : "bad"}`}>
                      <strong>{answerResult.is_correct ? "正解" : "不正解"}</strong>
                      <p>{answerResult.explanation}</p>
                    </div>

                    <div className="post-answer-actions">
                      <button
                        type="button"
                        onClick={onNextQuestion}
                        disabled={totalActiveQuestions === 0}
                      >
                        次の問題へ
                      </button>
                      <button type="button" className="secondary" onClick={onRetryQuestion}>
                        もう一度解く
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => onAddToReview(practiceQuestion)}
                        disabled={isCurrentQuestionInReview}
                      >
                        {isCurrentQuestionInReview ? "復習に追加済み" : "復習に追加"}
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => onEditQuestion(practiceQuestion)}
                      >
                        この問題を編集
                      </button>
                    </div>

                    <form className="follow-up-box" onSubmit={onFollowUpSubmit}>
                      <label>
                        解説について質問
                        <textarea
                          value={followUpQuestion}
                          onChange={(event) =>
                            onFollowUpQuestionChange(event.target.value)
                          }
                          placeholder="なぜ他の選択肢より適切なの？"
                          rows={3}
                          required
                        />
                      </label>
                      <button type="submit" disabled={chatLoading || !followUpQuestion.trim()}>
                        質問する
                      </button>
                      {followUpAnswer && (
                        <div className="tutor-answer">
                          <strong>Dummyチューター</strong>
                          <p>{followUpAnswer}</p>
                        </div>
                      )}
                    </form>
                  </>
                )}
              </>
            ) : (
              <p className="empty-state">有効な問題が選択されていません。</p>
            )}
          </div>
        )}

        {studyMode === "history" && (
          <div>
            <div className="panel-heading compact-heading">
              <h2>最近の解答</h2>
              <span>{history.length}件保存</span>
            </div>
            <div className="history-list">
              {history.length === 0 && (
                <p className="empty-state">まだ解答履歴はありません。</p>
              )}
              {history.map((item) => (
                <article className="history-row" key={item.id}>
                  <span className={`status-dot ${item.is_correct ? "ok" : "bad"}`} />
                  <div>
                    <h3>{item.question_stem}</h3>
                    <p>{new Date(item.answered_at).toLocaleString("ja-JP")}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          )}
      </div>
    </section>
  );
}

export default StudyView;
