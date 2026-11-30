import { Link } from 'react-router-dom';
import './Legal.css';

const CONTACT = 'jairuscollantes0@gmail.com';
const UPDATED = '30 November 2026';

export default function Privacy() {
  return (
    <article className="legal">
      <header className="legal__header">
        <p className="legal__kicker">Legal</p>
        <h1>Privacy Policy</h1>
        <p className="legal__meta">Last updated: {UPDATED}</p>
        <p className="legal__lead">
          This policy explains what Knoviq collects, why we collect it, who we share it with, and the
          choices you have. It applies to the Knoviq website and app.
        </p>
      </header>

      <nav className="legal__toc" aria-label="On this page">
        <p className="legal__toc-title">On this page</p>
        <ol>
          <li><a href="#who-we-are">Who we are</a></li>
          <li><a href="#what-we-collect">What we collect</a></li>
          <li><a href="#why">Why we use it</a></li>
          <li><a href="#ai">AI-generated lessons</a></li>
          <li><a href="#cookies">Cookies and local storage</a></li>
          <li><a href="#sharing">Who we share it with</a></li>
          <li><a href="#transfers">International transfers</a></li>
          <li><a href="#retention">How long we keep it</a></li>
          <li><a href="#security">Security</a></li>
          <li><a href="#rights">Your rights</a></li>
          <li><a href="#children">Children</a></li>
          <li><a href="#changes">Changes</a></li>
          <li><a href="#contact">Contact</a></li>
        </ol>
      </nav>

      <section id="who-we-are">
        <h2>1. Who we are</h2>
        <p>
          Knoviq is operated by <strong>Jairus Mark Collantes</strong>, an individual based in the
          Philippines. For the purposes of data protection law, we are the controller of the personal
          data described in this policy.
        </p>
        <p>
          This policy is written to meet our obligations under the Philippine Data Privacy Act of 2012
          and, where it applies, the EU/UK General Data Protection Regulation (GDPR) and California
          privacy law. If you use Knoviq from another country, local consumer and privacy rights that
          cannot be waived still apply to you.
        </p>
      </section>

      <section id="what-we-collect">
        <h2>2. What we collect</h2>
        <p>We collect the following categories of personal data:</p>
        <ul>
          <li>
            <strong>Account data.</strong> Your email address, password (stored only as a securely
            hashed value by our authentication provider), account creation date, and authentication
            metadata. We never see or store your password in plain text.
          </li>
          <li>
            <strong>Profile data.</strong> The name, handle, initials, and bio you choose to add.
          </li>
          <li>
            <strong>Learning data.</strong> Topics you create or select, lessons and questions
            generated for you, your answers, scores, attempt history, streaks, and mastery statistics.
          </li>
          <li>
            <strong>Generation data.</strong> The topic text you submit when asking Knoviq to create a
            lesson, the date of the request, and whether it succeeded, failed, or was rate-limited.
          </li>
          <li>
            <strong>Technical data.</strong> IP address, browser and device information, timestamps, and
            server logs generated when you load the site or call our API. These are produced
            automatically by our hosting and database providers.
          </li>
          <li>
            <strong>Communications.</strong> If you email us, we keep the message and our reply so we
            can help you and keep a record of the request.
          </li>
        </ul>
        <p>
          We do not intentionally collect payment data (Knoviq is currently free), precise location,
          health data, biometric data, or government identifiers. Please do not submit sensitive
          personal information about yourself or anyone else in a topic prompt, profile field, or
          lesson answer.
        </p>
        <p>
          We do not use third-party advertising or analytics trackers at this time. If that changes, we
          will update this policy and, where required, ask for consent before non-essential tracking
          runs.
        </p>
      </section>

      <section id="why">
        <h2>3. Why we use it</h2>
        <p>We use personal data for these purposes and on these legal bases:</p>
        <ul>
          <li>
            <strong>To provide the service you asked for</strong> — creating your account, generating
            lessons, checking answers, saving attempts, and showing your progress. Legal basis:
            performance of our contract with you.
          </li>
          <li>
            <strong>To keep Knoviq safe and working</strong> — preventing abuse, enforcing quotas,
            debugging errors, and protecting against unauthorized access. Legal basis: our legitimate
            interests in operating a secure service, and compliance with legal obligations.
          </li>
          <li>
            <strong>To respond to you</strong> — handling support, privacy, and legal requests. Legal
            basis: performance of our contract, legitimate interests, or legal obligation, depending
            on the request.
          </li>
          <li>
            <strong>To meet the law</strong> — keeping records, responding to valid legal process, and
            enforcing our <Link to="/terms">Terms of Service</Link>. Legal basis: legal obligation and
            legitimate interests.
          </li>
          <li>
            <strong>With your consent</strong> — for any optional feature we add later that requires
            consent, such as non-essential analytics or marketing email. You can withdraw consent at
            any time.
          </li>
        </ul>
        <p>
          We do not sell your personal data, and we do not share it for cross-context behavioral
          advertising.
        </p>
      </section>

      <section id="ai">
        <h2>4. AI-generated lessons</h2>
        <p>
          Knoviq uses third-party AI model providers to generate lesson text and quiz questions. When
          you submit a topic, that topic text and related generation context are sent to the AI
          provider so it can produce the lesson. Generated lesson content is then stored with your
          account.
        </p>
        <p>
          Do not include personal, confidential, or sensitive information in a topic prompt. Treat
          AI-generated lessons as study aids, not as verified facts or professional advice. They can be
          incomplete, outdated, or wrong. See the <Link to="/terms">Terms of Service</Link> for more.
        </p>
        <p>
          We configure our providers to process this data on our instructions and, where available, not
          to use it to train their public models. Provider retention and processing terms are governed
          by our agreements with them.
        </p>
      </section>

      <section id="cookies">
        <h2>5. Cookies and local storage</h2>
        <p>
          Knoviq does not use advertising cookies or third-party tracking cookies. We use browser local
          storage to keep you signed in: our authentication provider stores a session token in your
          browser so you do not have to enter your password on every page. This storage is strictly
          necessary to provide the service you requested, so it does not require consent under
          applicable cookie rules.
        </p>
        <p>
          You can clear this storage through your browser settings, but doing so will sign you out.
          Blocking it entirely may prevent the account features from working.
        </p>
      </section>

      <section id="sharing">
        <h2>6. Who we share it with</h2>
        <p>
          We share personal data only with service providers that help us run Knoviq, and only as
          needed for the purposes above. Our current categories of recipients are:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong> — authentication, database, and row-level security.
          </li>
          <li>
            <strong>Vercel</strong> — website hosting, serverless functions, and technical logs.
          </li>
          <li>
            <strong>AI model providers</strong> — processing topic prompts and generating lesson
            content.
          </li>
          <li>
            <strong>Professional advisers and authorities</strong> — where necessary to comply with
            law, respond to valid legal process, protect our rights, or investigate abuse.
          </li>
          <li>
            <strong>A successor</strong> — if Knoviq is merged, acquired, or its assets are
            transferred, subject to this policy and applicable law.
          </li>
        </ul>
        <p>
          These providers are bound by their own terms and, where required, data processing agreements.
          We do not authorize them to use your personal data for their own advertising.
        </p>
      </section>

      <section id="transfers">
        <h2>7. International transfers</h2>
        <p>
          Our providers may store and process data in the United States and other countries outside the
          Philippines. Those countries may have different data protection laws. Where required, we rely
          on appropriate safeguards such as standard contractual clauses and provider data processing
          terms. You can contact us for more information about the safeguards used for your data.
        </p>
      </section>

      <section id="retention">
        <h2>8. How long we keep it</h2>
        <p>
          We keep account, profile, and learning data for as long as your account exists. When you
          delete your account from your profile page, we delete your account record, profile, learning
          attempts, generated lessons and topics created by you, and generation records. Deletion is
          processed promptly and ordinarily completed within 30 days.
        </p>
        <p>
          Residual copies may remain in provider backups and logs for a limited period (generally up to
          30 days) before being overwritten or deleted through the provider’s normal retention cycle.
          We may keep limited records longer where the law requires it, to resolve a dispute, or to
          prevent fraud and abuse.
        </p>
      </section>

      <section id="security">
        <h2>9. Security</h2>
        <p>
          We use technical and organizational measures appropriate to the risk, including encrypted
          connections (HTTPS), row-level security in our database, restricted server-side access to
          service credentials, and limiting access to personal data to what is needed to operate
          Knoviq. No method of transmission or storage is completely secure, so we cannot guarantee
          absolute security.
        </p>
        <p>
          If we become aware of a personal data breach that is likely to result in a risk to your
          rights and freedoms, we will notify the relevant authority and affected users where required
          by law.
        </p>
      </section>

      <section id="rights">
        <h2>10. Your rights</h2>
        <p>
          Depending on where you live, you may have the right to:
        </p>
        <ul>
          <li>access the personal data we hold about you;</li>
          <li>correct inaccurate or incomplete data;</li>
          <li>delete your account and personal data;</li>
          <li>receive a copy of your data in a portable format;</li>
          <li>object to or request restriction of certain processing;</li>
          <li>withdraw consent where processing is based on consent; and</li>
          <li>lodge a complaint with a supervisory authority.</li>
        </ul>
        <p>
          You can exercise deletion and export yourself from your <Link to="/profile">profile page</Link>.
          For anything else, email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We may need to verify
          your identity before acting. We will respond within the time required by law, generally
          within 30 days. We will not discriminate against you for exercising a privacy right.
        </p>
        <p>
          If you are in the Philippines, you can complain to the National Privacy Commission
          (<a href="https://privacy.gov.ph" target="_blank" rel="noreferrer">privacy.gov.ph</a>). If you
          are in the EU/UK, you can complain to your local data protection authority. If you are in
          California, you may also use an authorized agent to submit a request, subject to verification.
        </p>
        <p>
          <strong>California notice:</strong> in the past 12 months we have collected the categories of
          personal information described in section 2 for the business purposes described in section 3.
          We have not sold personal information or shared it for cross-context behavioral advertising.
          We do not use or disclose sensitive personal information for purposes that require a right to
          limit under California law.
        </p>
      </section>

      <section id="children">
        <h2>11. Children</h2>
        <p>
          Knoviq is not directed to children under 13, and we do not knowingly collect personal data
          from anyone under 13. If you are under 13, do not create an account or use the service. If
          the law where you live requires a higher age for valid consent to online services, you may
          use Knoviq only with permission from a parent or guardian.
        </p>
        <p>
          If we learn that we have collected personal data from a child under 13 without appropriate
          consent, we will delete it. If you believe a child has provided us data, contact us.
        </p>
      </section>

      <section id="changes">
        <h2>12. Changes to this policy</h2>
        <p>
          We may update this policy as Knoviq changes. We will post the new version here and update the
          date at the top. If a change is material, we will provide additional notice by email or in
          the app before it takes effect. Continued use after the effective date means you accept the
          updated policy.
        </p>
      </section>

      <section id="contact">
        <h2>13. Contact</h2>
        <p>
          Questions, requests, or complaints about privacy can be sent to:
        </p>
        <p className="legal__contact">
          Jairus Mark Collantes<br />
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a><br />
          Philippines
        </p>
        <p className="legal__note">
          This policy is provided for transparency and does not create rights beyond those provided by
          applicable law.
        </p>
      </section>

      <footer className="legal__footer">
        <Link to="/terms">Terms of Service</Link>
        <Link to="/">Back to Knoviq</Link>
      </footer>
    </article>
  );
}
