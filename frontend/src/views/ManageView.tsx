import { FormEvent, KeyboardEvent, MouseEvent, useState } from "react";
import StudyScopeSelector from "../components/StudyScopeSelector";
import type {
  Certification,
  IdValue,
  Question,
  QuestionContentInput,
  Topic,
} from "../types";

const statusLabels: Record<Question["status"], string> = {
  active: "有効",
  draft: "下書き",
};

const sourceLabels: Record<Question["source"], string> = {
  manual: "手動",
  generated: "生成",
};

type ManageViewProps = {
  certifications: Certification[];
  topics: Topic[];
  filteredQuestions: Question[];
  selectedCertificationId: IdValue;
  selectedTopicId: IdValue;
  selectedCertificationName: string;
  selectedQuestionId: IdValue;
  isEditingQuestion: boolean;
  certForm: { name: string; vendor: string; description: string };
  topicForm: { name: string; description: string };
  questionForm: QuestionContentInput;
  dummyPrompt: string;
  loading: boolean;
  onCertificationChange: (value: IdValue) => void;
  onTopicChange: (value: IdValue) => void;
  onQuestionSelect: (question: Question) => void;
  onNewQuestion: () => void;
  onCertFormChange: (value: {
    name: string;
    vendor: string;
    description: string;
  }) => void;
  onTopicFormChange: (value: { name: string; description: string }) => void;
  onQuestionFormChange: (value: QuestionContentInput) => void;
  onDummyPromptChange: (value: string) => void;
  onCertificationSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onTopicSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onQuestionSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDummyGenerate: () => void;
  onActivateQuestion: (question: Question) => void;
};

function ManageView({
  certifications,
  topics,
  filteredQuestions,
  selectedCertificationId,
  selectedTopicId,
  selectedCertificationName,
  selectedQuestionId,
  isEditingQuestion,
  certForm,
  topicForm,
  questionForm,
  dummyPrompt,
  loading,
  onCertificationChange,
  onTopicChange,
  onQuestionSelect,
  onNewQuestion,
  onCertFormChange,
  onTopicFormChange,
  onQuestionFormChange,
  onDummyPromptChange,
  onCertificationSubmit,
  onTopicSubmit,
  onQuestionSubmit,
  onDummyGenerate,
  onActivateQuestion,
}: ManageViewProps) {
  const [showCertificationForm, setShowCertificationForm] = useState(false);
  const [showTopicForm, setShowTopicForm] = useState(false);

  const setCorrectChoice = (index: number) => {
    onQuestionFormChange({
      ...questionForm,
      choices: questionForm.choices.map((choice, choiceIndex) => ({
        ...choice,
        is_correct: choiceIndex === index,
      })),
    });
  };

  const setChoiceText = (index: number, text: string) => {
    onQuestionFormChange({
      ...questionForm,
      choices: questionForm.choices.map((choice, choiceIndex) =>
        choiceIndex === index ? { ...choice, text } : choice,
      ),
    });
  };

  const handleQuestionKeyDown = (
    event: KeyboardEvent<HTMLElement>,
    question: Question,
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onQuestionSelect(question);
    }
  };

  const handleActivateClick = (
    event: MouseEvent<HTMLButtonElement>,
    question: Question,
  ) => {
    event.stopPropagation();
    onActivateQuestion(question);
  };

  return (
    <section className="workspace-grid manage-grid">
      <div className="panel">
        <StudyScopeSelector
          title="管理対象"
          certifications={certifications}
          topics={topics}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          onCertificationChange={onCertificationChange}
          onTopicChange={onTopicChange}
        />

        <div className="collapsible-section">
          <button
            type="button"
            className="secondary"
            onClick={() => setShowCertificationForm((current) => !current)}
          >
            {showCertificationForm ? "資格追加を閉じる" : "+ 資格を追加"}
          </button>
          {showCertificationForm && (
            <form className="stack" onSubmit={onCertificationSubmit}>
              <h3>資格を追加</h3>
              <input
                value={certForm.name}
                onChange={(event) =>
                  onCertFormChange({ ...certForm, name: event.target.value })
                }
                placeholder="AWS Certified Solutions Architect"
                required
              />
              <input
                value={certForm.vendor}
                onChange={(event) =>
                  onCertFormChange({ ...certForm, vendor: event.target.value })
                }
                placeholder="AWS"
              />
              <textarea
                value={certForm.description}
                onChange={(event) =>
                  onCertFormChange({ ...certForm, description: event.target.value })
                }
                placeholder="メモ（任意）"
                rows={2}
              />
              <button type="submit" disabled={loading}>
                資格を保存
              </button>
            </form>
          )}
        </div>

        <div className="collapsible-section">
          <button
            type="button"
            className="secondary"
            onClick={() => setShowTopicForm((current) => !current)}
          >
            {showTopicForm ? "トピック追加を閉じる" : "+ トピックを追加"}
          </button>
          {showTopicForm && (
            <form className="stack" onSubmit={onTopicSubmit}>
              <h3>トピックを追加</h3>
              <input
                value={topicForm.name}
                onChange={(event) =>
                  onTopicFormChange({ ...topicForm, name: event.target.value })
                }
                placeholder="IAM、VPC、ストレージ"
                required
              />
              <textarea
                value={topicForm.description}
                onChange={(event) =>
                  onTopicFormChange({ ...topicForm, description: event.target.value })
                }
                placeholder="メモ（任意）"
                rows={2}
              />
              <button type="submit" disabled={loading || selectedCertificationId === ""}>
                トピックを保存
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="panel panel-wide">
        <div className="panel-heading">
          <h2>{isEditingQuestion ? "問題編集" : "問題登録"}</h2>
          <span>{isEditingQuestion ? "選択中の問題を編集中" : "4択・正解1つ"}</span>
        </div>

        <form className="stack" onSubmit={onQuestionSubmit}>
          <label>
            問題文
            <textarea
              value={questionForm.stem}
              onChange={(event) =>
                onQuestionFormChange({ ...questionForm, stem: event.target.value })
              }
              placeholder="あるワークロードで..."
              rows={4}
              required
            />
          </label>

          <div className="choice-editor">
            {questionForm.choices.map((choice, index) => (
              <label className="choice-input" key={index}>
                <input
                  type="radio"
                  name="correct-choice"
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
              value={questionForm.explanation}
              onChange={(event) =>
                onQuestionFormChange({ ...questionForm, explanation: event.target.value })
              }
              placeholder="なぜその選択肢が最も適切か"
              rows={3}
              required
            />
          </label>

          <div className="button-row">
            <button type="submit" disabled={loading || selectedCertificationId === ""}>
              {isEditingQuestion ? "変更を保存" : "新規保存"}
            </button>
            {isEditingQuestion && (
              <button type="button" className="secondary" onClick={onNewQuestion}>
                新規作成に戻る
              </button>
            )}
            <button
              type="button"
              className="secondary"
              onClick={onDummyGenerate}
              disabled={loading || selectedCertificationId === ""}
            >
              下書きを生成
            </button>
          </div>

          <input
            value={dummyPrompt}
            onChange={(event) => onDummyPromptChange(event.target.value)}
            placeholder="Dummy Providerへの補足（任意）"
          />
        </form>
      </div>

      <div className="panel panel-wide">
        <div className="panel-heading">
          <h2>問題一覧</h2>
          <span>{filteredQuestions.length}件表示</span>
        </div>

        <div className="question-list">
          {filteredQuestions.length === 0 && (
            <p className="empty-state">選択中の範囲に問題はありません。</p>
          )}
          {filteredQuestions.map((question) => (
            <article
              className={`question-row clickable-row ${
                selectedQuestionId === question.id ? "selected" : ""
              }`}
              key={question.id}
              role="button"
              tabIndex={0}
              onClick={() => onQuestionSelect(question)}
              onKeyDown={(event) => handleQuestionKeyDown(event, question)}
            >
              <div>
                <div className="row-meta">
                  <span className={`status-pill ${question.status}`}>
                    {statusLabels[question.status]}
                  </span>
                  <span>{sourceLabels[question.source]}</span>
                </div>
                <h3>{question.stem}</h3>
              </div>
              {question.status === "draft" && (
                <button
                  type="button"
                  className="secondary"
                  onClick={(event) => handleActivateClick(event, question)}
                >
                  有効化
                </button>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ManageView;
