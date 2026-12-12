import { WHATSAPP_NUMBER } from "@/data/institutes";

/**
 * Partner referral tracking.
 *  - https://algeria2malaysia.com/wa/KARIM         → remembers KARIM, opens WhatsApp with "APU KARIM"
 *    (the old /r/KARIM works the same; the click itself is counted by the script in index.html)
 *  - https://algeria2malaysia.com/wa/KARIM?to=site → remembers KARIM, opens the website
 *  - https://algeria2malaysia.com/wa/instagram     → social channel, not a partner: handled fully in index.html
 *  - any page with ?ref=KARIM                       → remembers KARIM
 * The code is kept 90 days and sent with the website forms (first partner wins in the CRM).
 */

const KEY = "a2m_ref";
const TTL_MS = 90 * 24 * 60 * 60 * 1000;

function clean(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
}

function remember(code: string) {
  const c = clean(code);
  if (c.length < 2) return;
  try {
    // Do not overwrite an earlier partner that is still valid
    const prev = readRaw();
    if (prev && prev.code !== c) return;
    localStorage.setItem(KEY, JSON.stringify({ code: c, at: Date.now() }));
  } catch {
    /* private mode — ignore */
  }
}

function readRaw(): { code: string; at: number } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code: string; at: number };
    if (!v.code || Date.now() - v.at > TTL_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return v;
  } catch {
    return null;
  }
}

export function getReferralCode(): string | undefined {
  return readRaw()?.code;
}

/** Runs before the app renders. Returns true when the page is redirecting away. */
export function handleReferral(): boolean {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);

  const ref = params.get("ref");
  if (ref) remember(ref);

  const m = pathname.match(/^\/(?:wa|r)\/([^/]+)\/?$/i);
  if (!m) return false;

  const code = clean(decodeURIComponent(m[1]));
  const redirecting = (window as { __a2mRedirecting?: boolean }).__a2mRedirecting;
  if (redirecting && /^(INSTAGRAM|FACEBOOK|TIKTOK|SNAPCHAT|YOUTUBE)$/.test(code)) return true;
  remember(code);
  // index.html already counted the click and is opening WhatsApp
  if (redirecting) return true;
  if (params.get("to") === "site") {
    window.location.replace("/");
  } else {
    const text = encodeURIComponent(`APU ${code}`);
    window.location.replace(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`);
  }
  return true;
}
