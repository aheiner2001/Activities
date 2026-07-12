export function ErrorBanner({
  message,
  onClose,
}: {
  message: string
  onClose?: () => void
}) {
  if (!message) return null
  return (
    <div
      role="alert"
      style={{
        border: '1px solid var(--danger)',
        color: 'var(--danger)',
        padding: '0.75rem',
        marginBottom: '1rem',
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <span>{message}</span>
      {onClose ? (
        <button type="button" className="secondary" onClick={onClose}>
          Dismiss
        </button>
      ) : null}
    </div>
  )
}
