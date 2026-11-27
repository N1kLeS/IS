interface RefreshButtonProps {
  busy: boolean;
  onClick: () => void;
}

export default function RefreshButton({ busy, onClick }: RefreshButtonProps) {
  return (
    <button
      type="button"
      className="action-button refresh-button"
      onClick={() => { if (!busy) onClick(); }}
      aria-disabled={busy}
      aria-label="Обновить"
      aria-busy={busy}
      title="Обновить список организаций"
    >
      Обновить
    </button>
  );
}
