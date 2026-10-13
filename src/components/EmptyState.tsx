import type { Language } from "../types";
import { messages } from "../messages";

type EmptyStateProps = {
  onFileChange: (files: File[]) => void;
  copy: (typeof messages)[Language];
};

export function EmptyState({ onFileChange, copy }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-card">
        <p className="eyebrow">{copy.focusedMvp}</p>
        <h2>{copy.emptyTitle}</h2>
        <p>{copy.emptyDescription}</p>
        <label className="primary-upload">
          <span>{copy.selectPdf}</span>
          <input
            type="file"
            accept="application/pdf"
            multiple
            onChange={(event) => onFileChange(Array.from(event.target.files ?? []))}
          />
        </label>
      </div>
    </div>
  );
}
