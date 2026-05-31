import { FormEvent, useEffect, useMemo, useState } from "react";
import type { IdValue, Question, QuestionContentInput } from "../types";

type DraftReviewPanelProps = {
  draftQuestions: Question[];
  loading: boolean;
  onQuestionUpdate: (questionId: number, payload: QuestionContentInput) => Promise<void>;
  onActivateQuestion: (question: Question) => void;
  onAskExplanationQuestion: (questionId: number, message: string) => Promise<string>;
};

const emptyReviewForm = (): QuestionContentInput => ({
  stem: "",
  explanation: "",
  choices: [
    { text: "", is_correct: true },
    { text: "", is_correct: false },
    { text: "", is_correct: false },
    { text: "", is_correct: false },
  ],
});

function toReviewForm(question: Question): QuestionContentInput {
  return {
    stem: question.stem,
    explanation: question.explanation,
    choices: question.choices.map((choice) => ({
      text: choice.text,
      is_correct: choice.is_correct,
    })),
  };
}

function DraftReviewPanel({
  draftQuestions,
  loading,
  onQuestionUpdate,
  onActivateQuestion,
  onAskExplanationQuestion,
}: DraftReviewPanelProps) {
  const [selectedDraftId, setSelectedDraftId] = useState<IdValue>("");
  const [reviewForm, setReviewForm] = useState<QuestionContentInput>(emptyReviewForm());
  const [followUpQuestion, setFollowUpQuestion] = useState("");
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const selectedDraft = useMemo(() => {
    return draftQuestions.find((question) => question.id === selectedDraftId) ?? null;
  }, [draftQuestions, selectedDraftId]);

  useEffect(() => {
    if (draftQuestions.some((question) => question.id === selectedDraftId)) {
      return;
    }
    setSelectedDraftId(draftQuestions[0]?.id ?? "");
  }, [draftQuestions, selectedDraftId]);

  useEffect(() => {
    if (!selectedDraft) {
      setReviewForm(emptyReviewForm());
      setFollowUpQuestion("");
      setFollowUpAnswer("");
      return;
    }
    setReviewForm(toReviewForm(selectedDraft));
    setFollowUpQuestion("");
    setFollowUpAnswer("");
  }, [selectedDraft]);

  const setCorrectChoice = (index: number) => {
    setReviewForm((current) => ({
      ...current,
      choices: current.choices.map((choice, choiceIndex) => ({
        ...choice,
        is_correct: choiceIndex === index,
      })),
    }));
  };

  const setChoiceText = (index: number, text: string) => {
    setReviewForm((current) => ({
      ...current,
      choices: current.choices.map((choice, choiceIndex) =>
        choiceIndex === index ? { ...choice, text } : choice,
      ),
    }));
  };

  const handleReviewSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDraft) {
      return;
    }
    void onQuestionUpdate(selectedDraft.id, reviewForm);
  };

  const handleFollowUpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDraft || !followUpQuestion.trim()) {
      return;
    }

    setChatLoading(true);
    setFollowUpAnswer("");
    onAskExplanationQuestion(selectedDraft.id, followUpQuestion)
      .then((answer) => {
        setFollowUpAnswer(answer);
      })
      .finally(() => {
        setChatLoading(false);
      });
  };

  return (
    <div className="review-panel">
      <div className="panel-heading compact-heading">
        <h2>下書きレビュー</h2>
        <span>{draftQuestions.length}件</span>
      </div>

      {draftQuestions.length === 0 ? (
        <p className="empty-state">レビュー待ちの下書き問題はありません。</p>
      ) : (
        <>
          <label>
            レビュー対象
            <select
              value={selectedDraftId}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setSelectedDraftId(value ? Number(value) : "");
              }}
            >
              {draftQuestions.map((question) => (
                <option key={question.id} value={question.id}>
                  {question.stem.slice(0, 80)}
                </option>
              ))}
            </select>
          </label>

          {selectedDraft && (
            <div className="review-layout">
              <section className="review-read">
                <div className="review-block">
                  <h3>問題文</h3>
                  <p>{selectedDraft.stem}</p>
                </div>

                <div className="review-block">
                  <h3>選択肢</h3>
                  <div className="answer-list">
                    {selectedDraft.choices.map((choice) => (
                      <div className="answer-option readonly-answer" key={choice.id}>
                        <span>{String.fromCharCode(65 + choice.position)}</span>
                        <strong>{choice.text}</strong>
                        {choice.is_correct && <em>正解</em>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="review-block">
                  <h3>解説</h3>
                  <p>{selectedDraft.explanation}</p>
                </div>

                <form className="follow-up-box" onSubmit={handleFollowUpSubmit}>
                  <label>
                    解説について質問
                    <textarea
                      value={followUpQuestion}
                      onChange={(event) => setFollowUpQuestion(event.target.value)}
                      placeholder="この問題で確認すべき概念は？"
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
              </section>

              <form className="review-edit stack" onSubmit={handleReviewSave}>
                <h3>レビュー編集</h3>
                <label>
                  問題文
                  <textarea
                    value={reviewForm.stem}
                    onChange={(event) =>
                      setReviewForm({ ...reviewForm, stem: event.target.value })
                    }
                    rows={4}
                    required
                  />
                </label>

                <div className="choice-editor">
                  {reviewForm.choices.map((choice, index) => (
                    <label className="choice-input" key={index}>
                      <input
                        type="radio"
                        name="review-correct-choice"
                        checked={choice.is_correct}
                        onChange={() => setCorrectChoice(index)}
                      />
                      <span>{String.fromCharCode(65 + index)}</span>
                      <input
                        value={choice.text}
                        onChange={(event) => setChoiceText(index, event.target.value)}
                        placeholder={`選択肢 ${String.fromCharCode(65 + index)}`}
                        required
                      />
                    </label>
                  ))}
                </div>

                <label>
                  解説
                  <textarea
                    value={reviewForm.explanation}
                    onChange={(event) =>
                      setReviewForm({ ...reviewForm, explanation: event.target.value })
                    }
                    rows={4}
                    required
                  />
                </label>

                <div className="button-row">
                  <button type="submit" disabled={loading}>
                    修正を保存
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => onActivateQuestion(selectedDraft)}
                    disabled={loading}
                  >
                    学習問題として有効化
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default DraftReviewPanel;
