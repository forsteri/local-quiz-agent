import type {
  AnswerHistory,
  AnswerResult,
  Certification,
  ChoiceInput,
  ExplanationChatResponse,
  Question,
  QuestionContentInput,
  QuestionStatus,
  Topic,
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : response.statusText;
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export function listCertifications(): Promise<Certification[]> {
  return request<Certification[]>("/api/certifications");
}

export function createCertification(payload: {
  name: string;
  vendor?: string;
  description?: string;
}): Promise<Certification> {
  return request<Certification>("/api/certifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listTopics(certificationId?: number): Promise<Topic[]> {
  const query = certificationId ? `?certification_id=${certificationId}` : "";
  return request<Topic[]>(`/api/topics${query}`);
}

export function createTopic(payload: {
  certification_id: number;
  name: string;
  description?: string;
}): Promise<Topic> {
  return request<Topic>("/api/topics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listQuestions(): Promise<Question[]> {
  return request<Question[]>("/api/questions");
}

export function createQuestion(payload: {
  certification_id: number;
  topic_id?: number | null;
  stem: string;
  explanation: string;
  status: QuestionStatus;
  choices: ChoiceInput[];
}): Promise<Question> {
  return request<Question>("/api/questions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateQuestionStatus(
  questionId: number,
  status: QuestionStatus,
): Promise<Question> {
  return request<Question>(`/api/questions/${questionId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function updateQuestion(
  questionId: number,
  payload: QuestionContentInput,
): Promise<Question> {
  return request<Question>(`/api/questions/${questionId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function submitAnswer(
  questionId: number,
  selectedChoiceId: number,
): Promise<AnswerResult> {
  return request<AnswerResult>(`/api/questions/${questionId}/answer`, {
    method: "POST",
    body: JSON.stringify({ selected_choice_id: selectedChoiceId }),
  });
}

export function listAnswerHistory(): Promise<AnswerHistory[]> {
  return request<AnswerHistory[]>("/api/answer-history");
}

export function generateDummyQuestion(payload: {
  certification_id: number;
  topic_id?: number | null;
  prompt?: string;
}): Promise<Question> {
  return request<Question>("/api/ai/dummy/questions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function askDummyExplanationQuestion(payload: {
  question_id: number;
  message: string;
}): Promise<ExplanationChatResponse> {
  return request<ExplanationChatResponse>("/api/ai/dummy/explanation-chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
