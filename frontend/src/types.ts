export type QuestionStatus = "draft" | "active";
export type QuestionSource = "manual" | "generated";
export type IdValue = number | "";

export type Certification = {
  id: number;
  name: string;
  vendor?: string | null;
  description?: string | null;
  created_at: string;
};

export type Topic = {
  id: number;
  certification_id: number;
  name: string;
  description?: string | null;
  created_at: string;
};

export type Choice = {
  id: number;
  question_id: number;
  position: number;
  text: string;
  is_correct: boolean;
};

export type Question = {
  id: number;
  certification_id: number;
  topic_id?: number | null;
  stem: string;
  explanation: string;
  status: QuestionStatus;
  source: QuestionSource;
  created_at: string;
  choices: Choice[];
};

export type AnswerResult = {
  question_id: number;
  selected_choice_id: number;
  correct_choice_id: number;
  is_correct: boolean;
  explanation: string;
};

export type AnswerHistory = {
  id: number;
  question_id: number;
  question_stem: string;
  selected_choice_id: number;
  is_correct: boolean;
  answered_at: string;
};

export type ExplanationChatResponse = {
  question_id: number;
  answer: string;
};

export type ChoiceInput = {
  text: string;
  is_correct: boolean;
};

export type QuestionContentInput = {
  stem: string;
  explanation: string;
  choices: ChoiceInput[];
};
