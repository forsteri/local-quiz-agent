import { FormEvent } from "react";
import StudyScopeSelector from "../components/StudyScopeSelector";
import type {
  Certification,
  ChoiceInput,
  IdValue,
  Question,
  Topic,
} from "../types";

type ManageViewProps = {
  certifications: Certification[];
  topics: Topic[];
  filteredQuestions: Question[];
  selectedCertificationId: IdValue;
  selectedTopicId: IdValue;
  selectedCertificationName: string;
  certForm: { name: string; vendor: string; description: string };
  topicForm: { name: string; description: string };
  questionForm: {
    stem: string;
    explanation: string;
    choices: ChoiceInput[];
  };
  dummyPrompt: string;
  loading: boolean;
  onCertificationChange: (value: IdValue) => void;
  onTopicChange: (value: IdValue) => void;
  onCertFormChange: (value: {
    name: string;
    vendor: string;
    description: string;
  }) => void;
  onTopicFormChange: (value: { name: string; description: string }) => void;
  onQuestionFormChange: (value: {
    stem: string;
    explanation: string;
    choices: ChoiceInput[];
  }) => void;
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
  certForm,
  topicForm,
  questionForm,
  dummyPrompt,
  loading,
  onCertificationChange,
  onTopicChange,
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

  return (
    <section className="workspace-grid manage-grid">
      <div className="panel">
        <StudyScopeSelector
          title="Content Scope"
          certifications={certifications}
          topics={topics}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          onCertificationChange={onCertificationChange}
          onTopicChange={onTopicChange}
        />

        <form className="stack" onSubmit={onCertificationSubmit}>
          <h3>Add Certification</h3>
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
            placeholder="Optional notes"
            rows={2}
          />
          <button type="submit" disabled={loading}>
            Save certification
          </button>
        </form>

        <form className="stack" onSubmit={onTopicSubmit}>
          <h3>Add Topic</h3>
          <input
            value={topicForm.name}
            onChange={(event) =>
              onTopicFormChange({ ...topicForm, name: event.target.value })
            }
            placeholder="IAM, VPC, storage"
            required
          />
          <textarea
            value={topicForm.description}
            onChange={(event) =>
              onTopicFormChange({ ...topicForm, description: event.target.value })
            }
            placeholder="Optional notes"
            rows={2}
          />
          <button type="submit" disabled={loading || selectedCertificationId === ""}>
            Save topic
          </button>
        </form>
      </div>

      <div className="panel panel-wide">
        <div className="panel-heading">
          <h2>Question Register</h2>
          <span>4 choices, 1 correct</span>
        </div>

        <form className="stack" onSubmit={onQuestionSubmit}>
          <label>
            Question
            <textarea
              value={questionForm.stem}
              onChange={(event) =>
                onQuestionFormChange({ ...questionForm, stem: event.target.value })
              }
              placeholder="A workload needs..."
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
                  placeholder={`Choice ${String.fromCharCode(65 + index)}`}
                  required
                />
              </label>
            ))}
          </div>

          <label>
            Explanation
            <textarea
              value={questionForm.explanation}
              onChange={(event) =>
                onQuestionFormChange({ ...questionForm, explanation: event.target.value })
              }
              placeholder="Why the correct answer is best"
              rows={3}
              required
            />
          </label>

          <div className="button-row">
            <button type="submit" disabled={loading || selectedCertificationId === ""}>
              Save active question
            </button>
            <button
              type="button"
              className="secondary"
              onClick={onDummyGenerate}
              disabled={loading || selectedCertificationId === ""}
            >
              Generate draft
            </button>
          </div>

          <input
            value={dummyPrompt}
            onChange={(event) => onDummyPromptChange(event.target.value)}
            placeholder="Optional dummy provider focus"
          />
        </form>
      </div>

      <div className="panel panel-wide">
        <div className="panel-heading">
          <h2>Question List</h2>
          <span>{filteredQuestions.length} shown</span>
        </div>

        <div className="question-list">
          {filteredQuestions.length === 0 && (
            <p className="empty-state">No questions in the selected scope.</p>
          )}
          {filteredQuestions.map((question) => (
            <article className="question-row" key={question.id}>
              <div>
                <div className="row-meta">
                  <span className={`status-pill ${question.status}`}>
                    {question.status}
                  </span>
                  <span>{question.source}</span>
                </div>
                <h3>{question.stem}</h3>
              </div>
              {question.status === "draft" && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onActivateQuestion(question)}
                >
                  Activate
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
