import { useEffect, useRef, useState } from "react";

interface Props {
  title: string;
  description: string;
  onDelete: () => Promise<void>;
  onClose: () => void;
  onDeleted: () => void;
}

export default function DeleteRecordDialog({ title, description, onDelete, onClose, onDeleted }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function cancel() {
    if (pending.current) return;
    dialogRef.current?.close();
    onClose();
  }

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError("");
    try {
      await onDelete();
    } catch (failure) {
      pending.current = false;
      setDeleting(false);
      setError(failure instanceof Error ? failure.message : "Не удалось удалить запись");
      return;
    }
    dialogRef.current?.close();
    onDeleted();
  }

  return (
    <dialog ref={dialogRef} className="organization-dialog organization-delete-dialog"
      aria-labelledby="delete-title" aria-describedby="delete-description"
      onCancel={(event) => { event.preventDefault(); cancel(); }}>
      <div className="details-content">
        <header className="details-header"><h2 id="delete-title">{title}</h2></header>
        <div className="details-body">
          <p id="delete-description" className="details-message">
            {description} Отменить это действие нельзя.
          </p>
          {error && <p className="create-error" role="alert">{error}</p>}
        </div>
        <footer className="details-footer create-actions">
          <button type="button" className="action-button details-pill" autoFocus
            disabled={deleting} onClick={cancel}>Отмена</button>
          <button type="button" className="action-button details-pill organization-danger"
            disabled={deleting} onClick={() => void confirm()}>{deleting ? "Удаляем…" : "Удалить"}</button>
        </footer>
      </div>
    </dialog>
  );
}
