import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  askDummyExplanationQuestion,
  createCertification,
  createQuestion,
  createTopic,
  generateDummyQuestion,
  listAnswerHistory,
  listCertifications,
  listQuestions,
  listTopics,
  submitAnswer,
  updateQuestionStatus,
} from "./api";
import ManageView from "./views/ManageView";
import StudyView from "./views/StudyView";
import type {
  AnswerHistory,
  AnswerResult,
  Certification,
  ChoiceInput,
  IdValue,
  Question,
  Topic,
} from "./types";

const emptyChoices = (): ChoiceInput[] => [
  { text: "", is_correct: true },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
];

type AppView = "study" | "manage";

function App() {
  const [activeView, setActiveView] = useState<AppView>("study");
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [history, setHistory] = useState<AnswerHistory[]>([]);

  const [selectedCertificationId, setSelectedCertificationId] = useState<IdValue>("");
  const [selectedTopicId, setSelectedTopicId] = useState<IdValue>("");
  const [practiceQuestionId, setPracticeQuestionId] = useState<IdValue>("");
  const [selectedChoiceId, setSelectedChoiceId] = useState<IdValue>("");

  const [certForm, setCertForm] = useState({ name: "", vendor: "", description: "" });
  const [topicForm, setTopicForm] = useState({ name: "", description: "" });
  const [questionForm, setQuestionForm] = useState({
    stem: "",
    explanation: "",
    choices: emptyChoices(),
  });
  const [dummyPrompt, setDummyPrompt] = useState("");

  const [answerResult, setAnswerResult] = useState<AnswerResult | null>(null);
  const [followUpQuestion, setFollowUpQuestion] = useState("");
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const refreshAll = async () => {
    const [nextCertifications, nextTopics, nextQuestions, nextHistory] = await Promise.all([
      listCertifications(),
      listTopics(),
      listQuestions(),
      listAnswerHistory(),
    ]);
    setCertifications(nextCertifications);
    setTopics(nextTopics);
    setQuestions(nextQuestions);
    setHistory(nextHistory);

    if (selectedCertificationId === "" && nextCertifications.length > 0) {
      setSelectedCertificationId(nextCertifications[0].id);
    }
  };

  useEffect(() => {
    void refreshAll().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    });
  }, []);

  const filteredTopics = useMemo(() => {
    if (selectedCertificationId === "") {
      return [];
    }
    return topics.filter((topic) => topic.certification_id === selectedCertificationId);
  }, [selectedCertificationId, topics]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const matchesCertification =
        selectedCertificationId === "" ||
        question.certification_id === selectedCertificationId;
      const matchesTopic =
        selectedTopicId === "" || question.topic_id === selectedTopicId;
      return matchesCertification && matchesTopic;
    });
  }, [questions, selectedCertificationId, selectedTopicId]);

  const activeQuestions = useMemo(
    () => filteredQuestions.filter((question) => question.status === "active"),
    [filteredQuestions],
  );

  const practiceQuestion = useMemo(() => {
    return activeQuestions.find((question) => question.id === practiceQuestionId) ?? null;
  }, [activeQuestions, practiceQuestionId]);

  useEffect(() => {
    if (activeQuestions.some((question) => question.id === practiceQuestionId)) {
      return;
    }
    setPracticeQuestionId(activeQuestions[0]?.id ?? "");
    clearAnswerState();
  }, [activeQuestions, practiceQuestionId]);

  const runAction = async (action: () => Promise<string>) => {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const message = await action();
      await refreshAll();
      setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  const clearAnswerState = () => {
    setSelectedChoiceId("");
    setAnswerResult(null);
    setFollowUpQuestion("");
    setFollowUpAnswer("");
  };

  const handleCertificationChange = (value: IdValue) => {
    setSelectedCertificationId(value);
    setSelectedTopicId("");
    clearAnswerState();
  };

  const handleTopicChange = (value: IdValue) => {
    setSelectedTopicId(value);
    clearAnswerState();
  };

  const handlePracticeQuestionChange = (value: IdValue) => {
    setPracticeQuestionId(value);
    clearAnswerState();
  };

  const handleCertificationSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runAction(async () => {
      const certification = await createCertification(certForm);
      setCertForm({ name: "", vendor: "", description: "" });
      setSelectedCertificationId(certification.id);
      return "Certification saved.";
    });
  };

  const handleTopicSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedCertificationId === "") {
      setError("Select a certification first.");
      return;
    }
    void runAction(async () => {
      const topic = await createTopic({
        certification_id: selectedCertificationId,
        ...topicForm,
      });
      setTopicForm({ name: "", description: "" });
      setSelectedTopicId(topic.id);
      return "Topic saved.";
    });
  };

  const handleQuestionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedCertificationId === "") {
      setError("Select a certification first.");
      return;
    }
    void runAction(async () => {
      await createQuestion({
        certification_id: selectedCertificationId,
        topic_id: selectedTopicId || null,
        stem: questionForm.stem,
        explanation: questionForm.explanation,
        status: "active",
        choices: questionForm.choices,
      });
      setQuestionForm({ stem: "", explanation: "", choices: emptyChoices() });
      return "Question saved.";
    });
  };

  const handleDummyGenerate = () => {
    if (selectedCertificationId === "") {
      setError("Select a certification first.");
      return;
    }
    void runAction(async () => {
      await generateDummyQuestion({
        certification_id: selectedCertificationId,
        topic_id: selectedTopicId || null,
        prompt: dummyPrompt,
      });
      setDummyPrompt("");
      return "Dummy provider created a draft question.";
    });
  };

  const handleActivateQuestion = (question: Question) => {
    void runAction(async () => {
      await updateQuestionStatus(question.id, "active");
      return "Draft activated.";
    });
  };

  const handleAnswerSubmit = () => {
    if (!practiceQuestion || selectedChoiceId === "") {
      setError("Select an answer first.");
      return;
    }
    void runAction(async () => {
      const result = await submitAnswer(practiceQuestion.id, selectedChoiceId);
      setAnswerResult(result);
      setFollowUpAnswer("");
      return result.is_correct ? "Correct." : "Incorrect.";
    });
  };

  const handleFollowUpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!practiceQuestion || !answerResult) {
      setError("Check an answer before asking about the explanation.");
      return;
    }

    setChatLoading(true);
    setError("");
    setNotice("");
    setFollowUpAnswer("");
    askDummyExplanationQuestion({
      question_id: practiceQuestion.id,
      message: followUpQuestion,
    })
      .then((response) => {
        setFollowUpAnswer(response.answer);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      })
      .finally(() => {
        setChatLoading(false);
      });
  };

  const selectedCertificationName =
    certifications.find((certification) => certification.id === selectedCertificationId)
      ?.name ?? "No certification selected";

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Local-only certification study</p>
          <h1>Local Quiz Agent</h1>
        </div>
        <div className="header-stats" aria-label="Workspace summary">
          <span>{certifications.length} certs</span>
          <span>{topics.length} topics</span>
          <span>{questions.length} questions</span>
        </div>
      </header>

      <nav className="view-tabs" aria-label="Primary views">
        <button
          type="button"
          className={activeView === "study" ? "active" : ""}
          onClick={() => setActiveView("study")}
        >
          Study
        </button>
        <button
          type="button"
          className={activeView === "manage" ? "active" : ""}
          onClick={() => setActiveView("manage")}
        >
          Manage
        </button>
      </nav>

      {(notice || error) && (
        <div className={`banner ${error ? "banner-error" : "banner-ok"}`}>
          {error || notice}
        </div>
      )}

      {activeView === "study" ? (
        <StudyView
          certifications={certifications}
          topics={filteredTopics}
          activeQuestions={activeQuestions}
          history={history}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          practiceQuestionId={practiceQuestionId}
          selectedChoiceId={selectedChoiceId}
          practiceQuestion={practiceQuestion}
          answerResult={answerResult}
          followUpQuestion={followUpQuestion}
          followUpAnswer={followUpAnswer}
          loading={loading}
          chatLoading={chatLoading}
          onCertificationChange={handleCertificationChange}
          onTopicChange={handleTopicChange}
          onPracticeQuestionChange={handlePracticeQuestionChange}
          onSelectedChoiceChange={setSelectedChoiceId}
          onAnswerSubmit={handleAnswerSubmit}
          onFollowUpQuestionChange={setFollowUpQuestion}
          onFollowUpSubmit={handleFollowUpSubmit}
        />
      ) : (
        <ManageView
          certifications={certifications}
          topics={filteredTopics}
          filteredQuestions={filteredQuestions}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          certForm={certForm}
          topicForm={topicForm}
          questionForm={questionForm}
          dummyPrompt={dummyPrompt}
          loading={loading}
          onCertificationChange={handleCertificationChange}
          onTopicChange={handleTopicChange}
          onCertFormChange={setCertForm}
          onTopicFormChange={setTopicForm}
          onQuestionFormChange={setQuestionForm}
          onDummyPromptChange={setDummyPrompt}
          onCertificationSubmit={handleCertificationSubmit}
          onTopicSubmit={handleTopicSubmit}
          onQuestionSubmit={handleQuestionSubmit}
          onDummyGenerate={handleDummyGenerate}
          onActivateQuestion={handleActivateQuestion}
        />
      )}
    </main>
  );
}

export default App;
