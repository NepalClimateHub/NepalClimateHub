import { API_BASE_URL } from './index';

export interface PublicCertificateDetails {
  certificateNumber: string;
  name: string;
  role: string;
  teamName?: string | null;
  dateJoined: string;
  dateEnded: string | null;
  duration: string;
  certificateType: string;
  profilePicture: string | null;
  issuedAt?: string;
  organization: string;
}

interface PublicVerificationResponse {
  valid: boolean;
  status: 'VERIFIED' | 'NOT_FOUND' | 'REVOKED';
  message?: string;
  certificate?: PublicCertificateDetails;
}

export type CertificateVerificationResult =
  | { kind: 'verified'; certificate: PublicCertificateDetails }
  | { kind: 'revoked'; message?: string }
  /** A record exists but is no longer valid (e.g. expired). */
  | { kind: 'invalid'; message?: string }
  /** No certificate matches the code (HTTP 404, or 400 for a malformed code). */
  | { kind: 'not_found' };

export const VERIFY_UNAVAILABLE_MESSAGE =
  "We couldn't reach the verification server. Please check your connection and try again.";

/** Codes are case-insensitive; QR links and typed input may carry stray whitespace. */
export function normalizeVerificationCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}

/**
 * Must run in the visitor's browser, not during SSR: the backend logs the
 * requester's IP hash and user agent for each verification, which the CMS
 * shows in a certificate's verification logs.
 */
export async function verifyCertificate(
  code: string
): Promise<CertificateVerificationResult> {
  if (!API_BASE_URL) throw new Error(VERIFY_UNAVAILABLE_MESSAGE);

  let response: Response;
  try {
    response = await fetch(
      `${API_BASE_URL}/api/v1/public/certificates/verify`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: normalizeVerificationCode(code) }),
      }
    );
  } catch {
    // fetch() only rejects on network failures (offline, DNS, CORS).
    throw new Error(VERIFY_UNAVAILABLE_MESSAGE);
  }

  if (response.status === 404 || response.status === 400) {
    return { kind: 'not_found' };
  }
  if (response.status === 429) {
    throw new Error(
      'Too many verification attempts. Please wait a minute and try again.'
    );
  }
  if (!response.ok) throw new Error(VERIFY_UNAVAILABLE_MESSAGE);

  let body: PublicVerificationResponse | undefined;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  // A body that isn't a verification response (e.g. an HTML page from a
  // misconfigured API URL) is a server problem, not proof the code is fake.
  if (!body || typeof body.valid !== 'boolean') {
    throw new Error(VERIFY_UNAVAILABLE_MESSAGE);
  }

  if (body.valid && body.certificate) {
    return { kind: 'verified', certificate: body.certificate };
  }
  if (body.status === 'REVOKED') {
    return { kind: 'revoked', message: body.message };
  }
  if (body.status === 'NOT_FOUND') return { kind: 'not_found' };
  return { kind: 'invalid', message: body.message };
}

/**
 * Certificate dates are calendar dates stored as midnight UTC. Formatting in
 * the viewer's timezone would shift them a day west of UTC, so format in UTC.
 */
export function formatCertificateDate(value?: string | null): string {
  if (!value) return 'Present';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
