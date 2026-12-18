export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}) {
  return (
    <section className="auth-split">
      <aside className="auth-visual">
        <span className="badge">
          <span className="dot" /> {eyebrow}
        </span>
        <h1 className="display auth-title">{title}</h1>
        <p className="lead">{subtitle}</p>
      </aside>

      <div className="auth-form-wrap">
        <div className="auth-form">
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </div>
    </section>
  );
}
