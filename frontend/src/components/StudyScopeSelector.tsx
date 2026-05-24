import type { Certification, IdValue, Topic } from "../types";

type StudyScopeSelectorProps = {
  title?: string;
  certifications: Certification[];
  topics: Topic[];
  selectedCertificationId: IdValue;
  selectedTopicId: IdValue;
  selectedCertificationName: string;
  onCertificationChange: (value: IdValue) => void;
  onTopicChange: (value: IdValue) => void;
};

function StudyScopeSelector({
  title = "Study Scope",
  certifications,
  topics,
  selectedCertificationId,
  selectedTopicId,
  selectedCertificationName,
  onCertificationChange,
  onTopicChange,
}: StudyScopeSelectorProps) {
  return (
    <>
      <div className="panel-heading">
        <h2>{title}</h2>
        <span>{selectedCertificationName}</span>
      </div>

      <label>
        Certification
        <select
          value={selectedCertificationId}
          onChange={(event) => {
            const value = event.currentTarget.value;
            onCertificationChange(value ? Number(value) : "");
          }}
        >
          <option value="">Select</option>
          {certifications.map((certification) => (
            <option key={certification.id} value={certification.id}>
              {certification.vendor ? `${certification.vendor} - ` : ""}
              {certification.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Topic
        <select
          value={selectedTopicId}
          onChange={(event) => {
            const value = event.currentTarget.value;
            onTopicChange(value ? Number(value) : "");
          }}
          disabled={selectedCertificationId === ""}
        >
          <option value="">All topics</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

export default StudyScopeSelector;
