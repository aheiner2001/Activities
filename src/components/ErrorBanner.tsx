export function ErrorBanner({
  message,
  onClose,
}: {
  message: string
  onClose?: () => void
}) {
  if (!message) return null
  return (
    <div role="alert" className="error-banner">
      <span className="error-icon">!</span>
      <span className="error-text">{message}</span>
      {onClose ? (
        <button type="button" className="secondary small" onClick={onClose}>
          Dismiss
        </button>
      ) : null}
    </div>
  )
}
