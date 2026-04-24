// localStorage slot used by both the controller (for persisting the
// connection) and hydrateJoyIDRedirect (for writing the post-redirect
// auth on mobile). They must match or the mobile return flow silently
// fails — CCC reads an empty slot and shows the wallet picker again.
export const WALLET_STORAGE_KEY = "daoview.wallet.joyid_connection";

// UA-based mobile detection. The question we're answering is "does this
// device have an onboard passkey it can talk to natively?" — NOT "how
// wide is the viewport?" A desktop user in a narrow Chrome window still
// has no onboard passkey hardware and needs the QR-to-phone flow.
//
// Overridable via ?forceMobile=1 / ?forceDesktop=1 so users stuck on the
// wrong path can self-rescue.
//
// Mobile UA tokens that appear ONLY in mobile-intent user agents:
//   - Android / iPhone / iPad / iPod — all mainstream mobile browsers
//   - BlackBerry / IEMobile / Opera Mini / webOS — legacy, cheap to keep
//   - \bMobi\b — Firefox Android, Samsung Internet, future mobile UAs.
//     Bounded to avoid the looser "Mobile" token which shows up in some
//     desktop extension UA strings.
const MOBILE_UA_RE =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobi\b/i;

export function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;

  const params = new URLSearchParams(window.location.search);
  if (params.get("forceMobile") === "1") return true;
  if (params.get("forceDesktop") === "1") return false;

  // iPadOS 13+ identifies as desktop Safari. Catch it via the
  // touch-point heuristic: no modern desktop has a touch screen with
  // more than 1 concurrent touch point AND a Mac-like UA.
  const ua = navigator.userAgent;
  const isIPadMasqueradingAsMac =
    /Macintosh/.test(ua) &&
    typeof navigator.maxTouchPoints === "number" &&
    navigator.maxTouchPoints > 1;

  return MOBILE_UA_RE.test(ua) || isIPadMasqueradingAsMac;
}
