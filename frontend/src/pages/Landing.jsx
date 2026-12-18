import Logo from "../components/logo.jsx";
import { Link } from "react-router-dom";
import TiltCard from "../components/TiltCard.jsx";

export default function Landing() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="badge">
            <span className="dot" /> A little help for healthier habits
          </span>

          <h1 className="display">
            Small reminders.
            <br />
            <em>Better days.</em>
          </h1>

          <p className="lead">
            Take the guesswork out of taking your meds. MediMinder helps you
            build a medication routine that feels simple, steady, and yours.
          </p>

          <div className="cta-row">
            <Link to="/register" className="btn-primary">
              Try it now →
            </Link>
            <a href="#how" className="link-quiet">
              See how it works
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <Logo size={280} />
        </div>
      </section>

      <section id="how">
        <h2 className="section-title">How it works</h2>
        <div className="features">
          <TiltCard still>
            <h3>1. Add your medicines</h3>
            <p className="muted">
              Enter the name, dose, and how often you take each one.
            </p>
          </TiltCard>
          <TiltCard still>
            <h3>2. Set reminder times</h3>
            <p className="muted">
              Pick the times that fit your day, such as 08:00 and 20:00.
            </p>
          </TiltCard>
          <TiltCard still>
            <h3>3. Mark each dose</h3>
            <p className="muted">
              Tap taken or missed so you always know where you stand.
            </p>
          </TiltCard>
        </div>
      </section>

      <p className="footer-note">
        MediMinder supports medicine tracking and reminders. It does not replace
        medical advice. Always follow your doctor's and pharmacist's
        instructions.
      </p>
    </>
  );
}
