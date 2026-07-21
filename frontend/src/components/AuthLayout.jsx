function PulseLine() {
  return (
    <div className="pulse-line-wrap" aria-hidden="true">
      <svg viewBox="0 0 340 80" xmlns="http://www.w3.org/2000/svg">
        <path
          className="pulse-path"
          d="M0,40 L60,40 L75,40 L88,12 L102,68 L116,28 L128,40 L170,40
             L185,40 L198,12 L212,68 L226,28 L238,40 L340,40"
        />
      </svg>
    </div>
  )
}

function AuthLayout({ eyebrow, title, description, stats, children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-side">
        <div className="auth-side-content">
          <p className="eyebrow" style={{ color: 'var(--color-accent)' }}>
            {eyebrow}
          </p>
          <h1>{title}</h1>
          <p>{description}</p>

          {stats && (
            <div className="auth-side-stats">
              {stats.map((s) => (
                <div key={s.label}>
                  <span className="stat-value">{s.value}</span>
                  <span className="stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <PulseLine />
      </aside>

      <div className="auth-form-side">
        <div className="auth-card">{children}</div>
      </div>
    </div>
  )
}

export default AuthLayout
