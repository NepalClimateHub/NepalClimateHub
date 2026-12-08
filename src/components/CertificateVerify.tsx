import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  type CertificateVerificationResult,
  formatCertificateDate,
  normalizeVerificationCode,
  verifyCertificate,
} from '../api/certificates.api';

type VerifyState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'result'; code: string; result: CertificateVerificationResult };

interface CertificateVerifyProps {
  initialCode?: string;
}

const CONTACT_EMAIL = 'info@nepalclimatehub.org';

/** Keeps `?code=` in the address bar in sync so a result can be shared or reloaded. */
function syncCodeInUrl(code: string) {
  const url = new URL(window.location.href);
  if (code) url.searchParams.set('code', code);
  else url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', url);
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export const CertificateVerify: React.FC<CertificateVerifyProps> = ({
  initialCode = '',
}) => {
  const [code, setCode] = useState(normalizeVerificationCode(initialCode));
  const [state, setState] = useState<VerifyState>(
    initialCode ? { kind: 'loading' } : { kind: 'idle' }
  );
  // Ignores responses from a superseded request.
  const requestId = useRef(0);

  const runVerification = async (rawCode: string) => {
    const clean = normalizeVerificationCode(rawCode);
    if (!clean) {
      setState({
        kind: 'error',
        message: 'Please enter the verification code from the certificate.',
      });
      return;
    }

    const id = ++requestId.current;
    setCode(clean);
    setState({ kind: 'loading' });
    syncCodeInUrl(clean);

    try {
      const result = await verifyCertificate(clean);
      if (id === requestId.current) {
        setState({ kind: 'result', code: clean, result });
      }
    } catch (err) {
      if (id === requestId.current) {
        setState({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Something went wrong. Please try again.',
        });
      }
    }
  };

  // A QR code scan lands here with ?code=..., so verify straight away.
  useEffect(() => {
    if (initialCode) runVerification(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(code);
  };

  const reset = (keepCode: boolean) => {
    requestId.current++;
    if (!keepCode) setCode('');
    setState({ kind: 'idle' });
    syncCodeInUrl('');
  };

  if (state.kind === 'loading') {
    return (
      <div className="cv-card cv-loading" aria-live="polite">
        <span className="cv-spinner" aria-hidden="true" />
        <p>Verifying certificate…</p>
      </div>
    );
  }

  if (state.kind === 'result') {
    return (
      <div className="cv-card" aria-live="polite">
        <ResultView state={state} />
        <div className="cv-actions">
          {state.result.kind === 'not_found' && (
            <button
              type="button"
              className="cv-button cv-button--secondary"
              onClick={() => reset(true)}
            >
              Edit code and try again
            </button>
          )}
          <button
            type="button"
            className="cv-button"
            onClick={() => reset(false)}
          >
            Verify another certificate
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="cv-card cv-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="cv-code" className="cv-label">
        Verification code
      </label>
      <input
        id="cv-code"
        name="code"
        type="text"
        className="cv-input"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="e.g. 8K4N9M2P7X1V5Q3T"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={64}
      />
      <p className="cv-hint">
        Enter the code printed on the certificate, or scan its QR code.
      </p>

      {state.kind === 'error' && (
        <p className="cv-alert" role="alert">
          {state.message}
        </p>
      )}

      <button type="submit" className="cv-button" disabled={!code.trim()}>
        Verify certificate
      </button>
    </form>
  );
};

function ResultView({
  state,
}: {
  state: Extract<VerifyState, { kind: 'result' }>;
}) {
  const { result, code } = state;

  if (result.kind === 'verified') {
    const c = result.certificate;
    const details: Array<[string, string | null | undefined]> = [
      ['Certificate type', c.certificateType],
      ['Team', c.teamName],
      ['Joined', formatCertificateDate(c.dateJoined)],
      ['Completed', formatCertificateDate(c.dateEnded)],
      ['Duration', c.duration],
      ['Issued on', c.issuedAt ? formatCertificateDate(c.issuedAt) : null],
    ];

    return (
      <>
        <div className="cv-banner cv-banner--success">
          <span className="cv-banner__icon" aria-hidden="true">
            ✓
          </span>
          <div>
            <p className="cv-banner__title">Verified certificate</p>
            <p className="cv-banner__text">
              This certificate is authentic and was issued by{' '}
              {c.organization || 'Nepal Climate Hub'}.
            </p>
          </div>
        </div>

        <div className="cv-holder">
          {c.profilePicture ? (
            <img
              src={c.profilePicture}
              alt=""
              className="cv-avatar"
              width={72}
              height={72}
            />
          ) : (
            <span className="cv-avatar cv-avatar--initials" aria-hidden="true">
              {getInitials(c.name)}
            </span>
          )}
          <div>
            <h2 className="cv-holder__name">{c.name}</h2>
            <p className="cv-holder__role">{c.role}</p>
          </div>
        </div>

        <dl className="cv-details">
          {details
            .filter(([, value]) => Boolean(value))
            .map(([label, value]) => (
              <div key={label} className="cv-detail">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          <div className="cv-detail cv-detail--wide">
            <dt>Certificate number</dt>
            <dd className="cv-mono">{c.certificateNumber}</dd>
          </div>
        </dl>
      </>
    );
  }

  if (result.kind === 'revoked') {
    return (
      <div className="cv-banner cv-banner--warning">
        <span className="cv-banner__icon" aria-hidden="true">
          !
        </span>
        <div>
          <p className="cv-banner__title">Certificate revoked</p>
          <p className="cv-banner__text">
            {result.message ||
              'Nepal Climate Hub has revoked this certificate. It is no longer valid and should not be accepted.'}
          </p>
          <p className="cv-banner__text">
            Questions?{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>Contact {CONTACT_EMAIL}</a>
          </p>
        </div>
      </div>
    );
  }

  if (result.kind === 'invalid') {
    return (
      <div className="cv-banner cv-banner--danger">
        <span className="cv-banner__icon" aria-hidden="true">
          ✕
        </span>
        <div>
          <p className="cv-banner__title">Certificate not valid</p>
          <p className="cv-banner__text">
            {result.message ||
              'This certificate exists but is no longer valid.'}{' '}
            Please contact{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> if you have
            questions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="cv-banner cv-banner--danger">
        <span className="cv-banner__icon" aria-hidden="true">
          ✕
        </span>
        <div>
          <p className="cv-banner__title">Certificate not found</p>
          <p className="cv-banner__text">
            No certificate matches <span className="cv-mono">{code}</span>.
          </p>
        </div>
      </div>
      <div className="cv-reasons">
        <p className="cv-reasons__title">Common reasons</p>
        <ul>
          <li>The code was mistyped. Check each character carefully.</li>
          <li>
            The certificate was re-issued with a new code. Ask the holder for
            the latest one.
          </li>
          <li>
            The certificate was not issued by Nepal Climate Hub and may not be
            genuine.
          </li>
        </ul>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=Certificate%20verification%20inquiry`}
        >
          Report a suspicious certificate
        </a>
      </div>
    </>
  );
}
