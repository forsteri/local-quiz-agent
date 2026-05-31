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
  updateQuestion,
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
  QuestionContentInput,
  Topic,
} from "./types";

const emptyChoices = (): ChoiceInput[] => [
  { text: "", is_correct: true },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
];

const questionToForm = (question: Question): QuestionContentInput => ({
  stem: question.stem,
  explanation: question.explanation,
  choices: question.choices.map((choice) => ({
    text: choice.text,
    is_correct: choice.is_correct,
  })),
});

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
  const [selectedManageQuestionId, setSelectedManageQuestionId] = useState<IdValue>("");
  const [reviewQuestionIds, setReviewQuestionIds] = useState<number[]>(() => {
    try {
      const rawValue = window.localStorage.getItem("local-quiz-review-question-ids");
      if (!rawValue) {
        return [];
      }
      const parsed = JSON.parse(rawValue);
      return Array.isArray(parsed)
        ? parsed.filter((value): value is number => typeof value === "number")
        : [];
    } catch {
      return [];
    }
  });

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
      setError(err instanceof Error ? err.message : "データの読み込みに失敗しました。");
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "local-quiz-review-question-ids",
        JSON.stringify(reviewQuestionIds),
      );
    } catch {
      // 復習リストは補助的なローカル状態なので、保存不可でも学習機能は継続する。
    }
  }, [reviewQuestionIds]);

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

  const draftQuestions = useMemo(
    () => filteredQuestions.filter((question) => question.status === "draft"),
    [filteredQuestions],
  );

  const practiceQuestion = useMemo(() => {
    return activeQuestions.find((question) => question.id === practiceQuestionId) ?? null;
  }, [activeQuestions, practiceQuestionId]);

  const selectedManageQuestion = useMemo(() => {
    return questions.find((question) => question.id === selectedManageQuestionId) ?? null;
  }, [questions, selectedManageQuestionId]);

  const selectedTopicName =
    selectedTopicId === ""
      ? "すべてのトピック"
      : topics.find((topic) => topic.id === selectedTopicId)?.name ?? "トピック未選択";

  const currentQuestionNumber = practiceQuestion
    ? activeQuestions.findIndex((question) => question.id === practiceQuestion.id) + 1
    : 0;

  const scopedQuestionIds = useMemo(
    () => new Set(filteredQuestions.map((question) => question.id)),
    [filteredQuestions],
  );

  const scopedHistory = useMemo(
    () => history.filter((item) => scopedQuestionIds.has(item.question_id)),
    [history, scopedQuestionIds],
  );

  const accuracyRate =
    scopedHistory.length === 0
      ? null
      : Math.round(
          (scopedHistory.filter((item) => item.is_correct).length / scopedHistory.length) *
            100,
        );

  const scopedReviewCount = reviewQuestionIds.filter((id) =>
    scopedQuestionIds.has(id),
  ).length;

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
      setError(err instanceof Error ? err.message : "予期しないエラーが発生しました。");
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
    resetQuestionEditor();
    clearAnswerState();
  };

  const handleTopicChange = (value: IdValue) => {
    setSelectedTopicId(value);
    resetQuestionEditor();
    clearAnswerState();
  };

  const handlePracticeQuestionChange = (value: IdValue) => {
    setPracticeQuestionId(value);
    clearAnswerState();
  };

  const handleViewChange = (view: AppView) => {
    setNotice("");
    setError("");
    setActiveView(view);
  };

  const resetQuestionEditor = () => {
    setSelectedManageQuestionId("");
    setQuestionForm({ stem: "", explanation: "", choices: emptyChoices() });
  };

  const selectQuestionForEditing = (question: Question) => {
    setSelectedManageQuestionId(question.id);
    setSelectedCertificationId(question.certification_id);
    setSelectedTopicId(question.topic_id ?? "");
    setQuestionForm(questionToForm(question));
  };

  const handleCertificationSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runAction(async () => {
      const certification = await createCertification(certForm);
      setCertForm({ name: "", vendor: "", description: "" });
      setSelectedCertificationId(certification.id);
      return "資格を保存しました。";
    });
  };

  const handleTopicSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedCertificationId === "") {
      setError("先に資格を選択してください。");
      return;
    }
    void runAction(async () => {
      const topic = await createTopic({
        certification_id: selectedCertificationId,
        ...topicForm,
      });
      setTopicForm({ name: "", description: "" });
      setSelectedTopicId(topic.id);
      return "トピックを保存しました。";
    });
  };

  const handleQuestionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedCertificationId === "") {
      setError("先に資格を選択してください。");
      return;
    }
    void runAction(async () => {
      if (selectedManageQuestion) {
        await updateQuestion(selectedManageQuestion.id, questionForm);
        return "変更を保存しました。";
      }

      await createQuestion({
        certification_id: selectedCertificationId,
        topic_id: selectedTopicId || null,
        stem: questionForm.stem,
        explanation: questionForm.explanation,
        status: "active",
        choices: questionForm.choices,
      });
      resetQuestionEditor();
      return "問題を新規保存しました。";
    });
  };

  const handleDummyGenerate = () => {
    if (selectedCertificationId === "") {
      setError("先に資格を選択してください。");
      return;
    }
    void runAction(async () => {
      await generateDummyQuestion({
        certification_id: selectedCertificationId,
        topic_id: selectedTopicId || null,
        prompt: dummyPrompt,
      });
      setDummyPrompt("");
      return "Dummy Providerが下書き問題を作成しました。";
    });
  };

  const handleActivateQuestion = (question: Question) => {
    void runAction(async () => {
      await updateQuestionStatus(question.id, "active");
      return "下書きを有効化しました。";
    });
  };

  const handleQuestionUpdate = async (
    questionId: number,
    payload: QuestionContentInput,
  ) => {
    await runAction(async () => {
      await updateQuestion(questionId, payload);
      return "レビュー内容を保存しました。";
    });
  };

  const handleAskExplanationQuestion = async (
    questionId: number,
    message: string,
  ) => {
    const response = await askDummyExplanationQuestion({
      question_id: questionId,
      message,
    });
    return response.answer;
  };

  const handleAnswerSubmit = () => {
    if (!practiceQuestion || selectedChoiceId === "") {
      setError("解答を選択してください。");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    void submitAnswer(practiceQuestion.id, selectedChoiceId)
      .then(async (result) => {
        setAnswerResult(result);
        setFollowUpAnswer("");
        await refreshAll();
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "予期しないエラーが発生しました。");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleNextQuestion = () => {
    if (activeQuestions.length === 0) {
      return;
    }
    const currentIndex = practiceQuestion
      ? activeQuestions.findIndex((question) => question.id === practiceQuestion.id)
      : -1;
    const nextQuestion = activeQuestions[(currentIndex + 1) % activeQuestions.length];
    setPracticeQuestionId(nextQuestion.id);
    clearAnswerState();
  };

  const handleRetryQuestion = () => {
    clearAnswerState();
  };

  const handleAddToReview = (question: Question) => {
    setReviewQuestionIds((current) =>
      current.includes(question.id) ? current : [...current, question.id],
    );
  };

  const handleEditQuestionFromStudy = (question: Question) => {
    selectQuestionForEditing(question);
    setNotice("");
    setError("");
    setActiveView("manage");
  };

  const handleFollowUpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!practiceQuestion || !answerResult) {
      setError("採点後に解説への質問ができます。");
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
        setError(err instanceof Error ? err.message : "予期しないエラーが発生しました。");
      })
      .finally(() => {
        setChatLoading(false);
      });
  };

  const selectedCertificationName =
    certifications.find((certification) => certification.id === selectedCertificationId)
      ?.name ?? "資格未選択";

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">ローカル専用の資格学習</p>
          <h1>ローカルクイズエージェント</h1>
        </div>
        <div className="header-stats" aria-label="ワークスペース概要">
          <span>資格 {certifications.length}件</span>
          <span>トピック {topics.length}件</span>
          <span>問題 {questions.length}問</span>
        </div>
      </header>

      <nav className="view-tabs" aria-label="メイン画面">
        <button
          type="button"
          className={activeView === "study" ? "active" : ""}
          onClick={() => handleViewChange("study")}
        >
          学習
        </button>
        <button
          type="button"
          className={activeView === "manage" ? "active" : ""}
          onClick={() => handleViewChange("manage")}
        >
          管理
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
          draftQuestions={draftQuestions}
          activeQuestions={activeQuestions}
          history={history}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          selectedTopicName={selectedTopicName}
          currentQuestionNumber={currentQuestionNumber}
          totalActiveQuestions={activeQuestions.length}
          accuracyRate={accuracyRate}
          reviewCount={scopedReviewCount}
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
          onQuestionUpdate={handleQuestionUpdate}
          onActivateQuestion={handleActivateQuestion}
          onAskExplanationQuestion={handleAskExplanationQuestion}
          onPracticeQuestionChange={handlePracticeQuestionChange}
          onSelectedChoiceChange={setSelectedChoiceId}
          onAnswerSubmit={handleAnswerSubmit}
          onNextQuestion={handleNextQuestion}
          onRetryQuestion={handleRetryQuestion}
          onAddToReview={handleAddToReview}
          onEditQuestion={handleEditQuestionFromStudy}
          onFollowUpQuestionChange={setFollowUpQuestion}
          onFollowUpSubmit={handleFollowUpSubmit}
          isCurrentQuestionInReview={
            practiceQuestion ? reviewQuestionIds.includes(practiceQuestion.id) : false
          }
        />
      ) : (
        <ManageView
          certifications={certifications}
          topics={filteredTopics}
          filteredQuestions={filteredQuestions}
          selectedCertificationId={selectedCertificationId}
          selectedTopicId={selectedTopicId}
          selectedCertificationName={selectedCertificationName}
          selectedQuestionId={selectedManageQuestionId}
          isEditingQuestion={selectedManageQuestion !== null}
          certForm={certForm}
          topicForm={topicForm}
          questionForm={questionForm}
          dummyPrompt={dummyPrompt}
          loading={loading}
          onCertificationChange={handleCertificationChange}
          onTopicChange={handleTopicChange}
          onQuestionSelect={selectQuestionForEditing}
          onNewQuestion={resetQuestionEditor}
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
