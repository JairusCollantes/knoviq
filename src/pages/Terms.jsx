import { Link } from 'react-router-dom';
import './Legal.css';

const CONTACT = 'jairuscollantes0@gmail.com';
const UPDATED = '30 November 2026';

export default function Terms() {
  return (
    <article className="legal">
      <header className="legal__header">
        <p className="legal__kicker">Legal</p>
        <h1>Terms of Service</h1>
        <p className="legal__meta">Last updated: {UPDATED}</p>
        <p className="legal__lead">
          These terms are the agreement between you and Knoviq. By creating an account or using the
          service, you agree to them. Please read them, along with our{' '}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </header>

      <nav className="legal__toc" aria-label="On this page">
        <p className="legal__toc-title">On this page</p>
        <ol>
          <li><a href="#agreement">The agreement</a></li>
          <li><a href="#eligibility">Who can use Knoviq</a></li>
          <li><a href="#accounts">Your account</a></li>
          <li><a href="#service">The service</a></li>
          <li><a href="#ai-content">AI-generated content</a></li>
          <li><a href="#your-content">Your content</a></li>
          <li><a href="#acceptable-use">Acceptable use</a></li>
          <li><a href="#intellectual-property">Intellectual property</a></li>
          <li><a href="#third-parties">Third-party services</a></li>
          <li><a href="#termination">Suspension and termination</a></li>
          <li><a href="#disclaimers">Disclaimers</a></li>
          <li><a href="#liability">Limitation of liability</a></li>
          <li><a href="#indemnity">Indemnity</a></li>
          <li><a href="#governing-law">Governing law</a></li>
          <li><a href="#changes">Changes to these terms</a></li>
          <li><a href="#general">General</a></li>
          <li><a href="#contact">Contact</a></li>
        </ol>
      </nav>

      <section id="agreement">
        <h2>1. The agreement</h2>
        <p>
          Knoviq is operated by <strong>Jairus Mark Collantes</strong>, an individual based in the
          Philippines (“Knoviq”, “we”, “us”, “our”). These Terms of Service (“Terms”) govern your access
          to and use of the Knoviq website, app, and related services (together, the “Service”).
        </p>
        <p>
          By creating an account, clicking to accept these Terms, or using the Service, you agree to
          these Terms and to our <Link to="/privacy">Privacy Policy</Link>. If you do not agree, do not
          use the Service. If you use the Service for an organization, you confirm you have authority
          to bind that organization to these Terms.
        </p>
      </section>

      <section id="eligibility">
        <h2>2. Who can use Knoviq</h2>
        <p>
          You must be at least 13 years old to use Knoviq. If you are under the age of majority where
          you live, you may use the Service only with the involvement and permission of a parent or
          guardian. If the law where you live requires a higher age for valid consent to online
          services, you may use Knoviq only with your parent’s or guardian’s permission.
        </p>
        <p>
          By using the Service, you confirm that you meet these requirements and that you are not barred
          from using the Service under applicable law.
        </p>
      </section>

      <section id="accounts">
        <h2>3. Your account</h2>
        <p>
          You need an account to generate lessons and save progress. You agree to provide a valid email
          address, keep your login credentials secure, and tell us promptly if you suspect unauthorized
          access. You are responsible for activity that happens through your account.
        </p>
        <p>
          Accounts are personal. Do not share your account or sell, transfer, or sublicense access to it
          without our permission. We may require email verification and may limit or suspend accounts
          that appear to be used for abuse.
        </p>
      </section>

      <section id="service">
        <h2>4. The service</h2>
        <p>
          Knoviq creates short interactive lessons and quizzes, checks your answers, and stores your
          progress. Lesson generation and other features may be subject to monthly, daily, or
          per-account limits.
        </p>
        <p>
          The Service is currently free, but we may add paid features, change limits, or discontinue
          features in the future. We will give reasonable notice of material changes that affect paid
          features. We do not guarantee that the Service will always be available, uninterrupted, or
          error-free. Maintenance, provider outages, and security measures may interrupt access.
        </p>
        <p>
          Knoviq is an independent study aid. It is not an accredited school, a substitute for a course,
          or a source of official certification.
        </p>
      </section>

      <section id="ai-content">
        <h2>5. AI-generated content</h2>
        <p>
          Lessons, questions, explanations, and other content may be generated by artificial
          intelligence. AI output can be inaccurate, incomplete, biased, outdated, or inappropriate.
          You are responsible for checking important facts against reliable sources before relying on
          them.
        </p>
        <p>
          Knoviq content is for general educational purposes only. It is not medical, legal, financial,
          safety, or other professional advice. Do not use it as the sole basis for a decision that
          could affect your health, safety, finances, or legal rights.
        </p>
        <p>
          We do not guarantee any particular learning outcome, grade, score, or exam result. If you are
          subject to academic-integrity rules, you are responsible for following them.
        </p>
      </section>

      <section id="your-content">
        <h2>6. Your content</h2>
        <p>
          You keep ownership of the content you submit to Knoviq, such as your profile details, topic
          prompts, and quiz answers (“Your Content”). You grant us a worldwide, non-exclusive,
          royalty-free license to host, store, reproduce, process, transmit, and display Your Content as
          needed to operate, secure, and improve the Service. This license ends when you delete Your
          Content or your account, except for copies in backups that are deleted on their normal cycle
          and records we must keep by law.
        </p>
        <p>
          You represent that you have the rights needed to submit Your Content and that it does not
          violate these Terms or anyone else’s rights. Do not submit confidential information, another
          person’s personal data without permission, or sensitive data such as health, financial, or
          government identifiers.
        </p>
        <p>
          Subject to these Terms and any third-party model terms, you may use lessons generated for your
          account for your own personal, non-commercial study. You may not resell, republish, or
          redistribute generated lessons as a competing product or dataset.
        </p>
      </section>

      <section id="acceptable-use">
        <h2>7. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>use the Service for anything illegal, fraudulent, or harmful;</li>
          <li>
            submit content that is harassing, hateful, sexually exploitative of minors, defamatory, or
            that violates another person’s privacy or intellectual property;
          </li>
          <li>
            attempt to access another user’s account, data, lessons, or attempts, or probe, scan, or
            test the security of the Service without written permission;
          </li>
          <li>
            scrape, crawl, or bulk-download the Service, or use bots or automated tools to generate
            lessons or bypass quotas;
          </li>
          <li>
            reverse engineer, decompile, or attempt to extract source code, model prompts, answer keys,
            or other non-public parts of the Service, except where the law expressly permits it;
          </li>
          <li>
            overload, disrupt, or interfere with the Service or its providers, including by sending
            malware or conducting denial-of-service attacks;
          </li>
          <li>impersonate another person or misrepresent your affiliation; or</li>
          <li>use the Service to build or train a competing product or dataset.</li>
        </ul>
        <p>
          We may investigate suspected violations and cooperate with law enforcement where appropriate.
        </p>
      </section>

      <section id="intellectual-property">
        <h2>8. Intellectual property</h2>
        <p>
          The Service, including the Knoviq name, logo, design, interface, software, and site content
          (other than Your Content and generated lesson text), is owned by us or our licensors and is
          protected by intellectual-property laws. These Terms give you a limited, revocable,
          non-exclusive, non-transferable right to use the Service for personal study in accordance with
          these Terms. No other rights are granted.
        </p>
      </section>

      <section id="third-parties">
        <h2>9. Third-party services</h2>
        <p>
          Knoviq relies on third-party providers for authentication, database hosting, site hosting, and
          AI generation. Your use of the Service may also be subject to those providers’ terms. We are
          not responsible for third-party services we do not control, but we choose providers with care
          and require appropriate safeguards where required by law.
        </p>
      </section>

      <section id="termination">
        <h2>10. Suspension and termination</h2>
        <p>
          You may stop using the Service at any time and may delete your account from your profile page.
          Deletion removes your account and associated learning data as described in our{' '}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
        <p>
          We may suspend or terminate your access if you materially violate these Terms, if we are
          required to by law, or if your use creates a security, legal, or operational risk. Where
          reasonable and lawful, we will give notice and an opportunity to address the issue. If we
          terminate for convenience, we will not charge you for a paid period you cannot use.
        </p>
        <p>
          Sections that by their nature should survive termination — including intellectual property,
          disclaimers, limitation of liability, indemnity, and governing law — will survive.
        </p>
      </section>

      <section id="disclaimers">
        <h2>11. Disclaimers</h2>
        <p>
          To the fullest extent permitted by law, the Service is provided “as is” and “as available”.
          We disclaim all warranties, express or implied, including warranties of merchantability,
          fitness for a particular purpose, accuracy, and non-infringement. We do not warrant that the
          Service will be uninterrupted, secure, or free of errors, or that content will be accurate or
          complete.
        </p>
        <p>
          Nothing in these Terms excludes or limits any warranty, right, or remedy that cannot be
          excluded or limited under the consumer law that applies to you.
        </p>
      </section>

      <section id="liability">
        <h2>12. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, we will not be liable for indirect, incidental,
          special, consequential, or punitive damages, or for lost profits, lost data, loss of goodwill,
          or the cost of substitute services, arising out of or related to your use of the Service.
        </p>
        <p>
          To the fullest extent permitted by law, our total aggregate liability for all claims arising
          out of or related to the Service or these Terms will not exceed the greater of (a) the amount
          you paid us for the Service in the 12 months before the event giving rise to the claim
          (currently zero) or (b) PHP 1,000.
        </p>
        <p>
          These limits do not apply to liability that cannot be limited by law, including liability for
          death or personal injury caused by negligence, fraud, or intentional misconduct.
        </p>
      </section>

      <section id="indemnity">
        <h2>13. Indemnity</h2>
        <p>
          To the extent permitted by law, you agree to indemnify and hold us harmless from claims,
          losses, and reasonable costs (including legal fees) arising from Your Content, your misuse of
          the Service, or your violation of these Terms or another person’s rights. This does not apply
          to claims caused by our own negligence or misconduct.
        </p>
      </section>

      <section id="governing-law">
        <h2>14. Governing law and disputes</h2>
        <p>
          These Terms are governed by the laws of the Republic of the Philippines, without regard to
          conflict-of-laws rules. Subject to the next paragraph, the courts of the Philippines have
          exclusive jurisdiction over disputes arising from these Terms or the Service.
        </p>
        <p>
          If you are a consumer resident elsewhere, this choice of law and forum does not deprive you of
          the protection of mandatory consumer laws in your country of residence, or of the right to
          bring a claim in your local courts where the law gives you that right. Nothing here prevents
          either party from seeking urgent injunctive relief or from bringing a claim before a competent
          data protection authority.
        </p>
        <p>
          Before filing a claim, please contact us so we can try to resolve the issue informally.
        </p>
      </section>

      <section id="changes">
        <h2>15. Changes to these terms</h2>
        <p>
          We may update these Terms from time to time. We will post the new version here and update the
          date at the top. If a change is material, we will provide additional notice by email or in the
          app before it takes effect. Continued use of the Service after the effective date means you
          accept the updated Terms.
        </p>
      </section>

      <section id="general">
        <h2>16. General</h2>
        <p>
          These Terms and the Privacy Policy are the entire agreement between you and us about the
          Service. If any provision is unenforceable, the rest remains in effect. Our failure to enforce
          a provision is not a waiver. You may not assign these Terms without our consent; we may assign
          them in connection with a merger, acquisition, or transfer of the Service. We are not liable
          for delays caused by events beyond our reasonable control.
        </p>
      </section>

      <section id="contact">
        <h2>17. Contact</h2>
        <p>Questions about these Terms or the Service can be sent to:</p>
        <p className="legal__contact">
          Jairus Mark Collantes<br />
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a><br />
          Philippines
        </p>
      </section>

      <footer className="legal__footer">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/">Back to Knoviq</Link>
      </footer>
    </article>
  );
}
