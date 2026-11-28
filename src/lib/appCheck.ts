/**
 * CIVICLENS AI — Firebase App Check Initialization
 *
 * App Check is REQUIRED by Firebase AI Logic (firebase/ai). Every call to
 * firebasevertexai.googleapis.com is validated by App Check on the server.
 * Without a valid token, requests fail with:
 *   401 "Firebase App Check token is invalid. (AI/fetch-error)"
 *
 * ── Environment separation ──────────────────────────────────────────────────
 *   Development (`import.meta.env.DEV === true`):
 *     - Supports a pre-registered debug token via .env.local:
 *         VITE_APP_CHECK_DEBUG=true
 *         VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=<your-registered-debug-token-uuid>
 *     - Debug token is set on `self.FIREBASE_APPCHECK_DEBUG_TOKEN` BEFORE
 *       `initializeAppCheck()` is called.
 *     - If no token is provided, falls back to auto-generation ONLY in secure
 *       contexts (`localhost` / `127.0.0.1` / `https://`) where `crypto.randomUUID`
 *       is available.
 *
 *   Production (`import.meta.env.PROD === true`):
 *     - Uses `ReCaptchaV3Provider` with `VITE_RECAPTCHA_SITE_KEY`.
 *     - NEVER enables debug mode or reads debug tokens.
 */

import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  CustomProvider,
  getToken,
  type AppCheck,
} from "firebase/app-check";
import app from "@/lib/firebase";

const IS_DEV: boolean = import.meta.env.DEV;
const IS_PROD: boolean = import.meta.env.PROD;
const DEBUG_FLAG: boolean = import.meta.env.VITE_APP_CHECK_DEBUG === "true";
const DEBUG_TOKEN: string | undefined = import.meta.env
  .VITE_FIREBASE_APPCHECK_DEBUG_TOKEN as string | undefined;
const RECAPTCHA_SITE_KEY: string | undefined = import.meta.env
  .VITE_RECAPTCHA_SITE_KEY as string | undefined;

let appCheckInstance: AppCheck | null = null;
let initAttempted = false;

function devLog(message: string) {
  if (IS_DEV) {
    console.info(message);
  }
}

/**
 * Configures `self.FIREBASE_APPCHECK_DEBUG_TOKEN` before `initializeAppCheck()`.
 * Never logs the actual debug token value.
 */
function configureDevDebugToken(): void {
  const trimmedToken = DEBUG_TOKEN?.trim();

  if (trimmedToken && trimmedToken.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = trimmedToken;
    devLog("[CivicLens] App Check configuration detected (pre-registered debug token).");
    return;
  }

  // Auto-generation in @firebase/app-check calls `crypto.randomUUID()`,
  // which only exists in secure contexts (https:// or http://localhost).
  const hasRandomUUID =
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function";

  if (!hasRandomUUID) {
    console.error(
      "[CivicLens] App Check debug token auto-generation requires a secure context " +
        "(http://localhost:8080 or https://) because crypto.randomUUID is unavailable on " +
        "non-localhost HTTP origins. Either open the app via http://localhost:8080 or " +
        "set VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local."
    );
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  devLog(
    "[CivicLens] App Check configuration detected (auto-generated debug token mode). " +
      "Register the printed debug token UUID in Firebase Console -> App Check -> Manage debug tokens, " +
      "then set VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local."
  );
}

/**
 * Initializes Firebase App Check exactly once using the existing Firebase app instance.
 * Safe to call multiple times (idempotent).
 */
export function initCivicLensAppCheck(): AppCheck | null {
  if (appCheckInstance) {
    return appCheckInstance;
  }
  if (initAttempted) {
    return null;
  }
  initAttempted = true;

  // Never enable debug mode in production builds, even if env vars are misconfigured.
  const useDebug = IS_DEV && !IS_PROD && (DEBUG_FLAG || !RECAPTCHA_SITE_KEY?.trim());

  if (useDebug) {
    configureDevDebugToken();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const debugGlobal = (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN;
    if (typeof debugGlobal !== "string" && debugGlobal !== true) {
      return null;
    }

    appCheckInstance = initializeAppCheck(app, {
      provider: new CustomProvider({
        getToken: () =>
          Promise.reject(
            new Error(
              "[CivicLens] App Check debug provider fallback reached. " +
                "Ensure FIREBASE_APPCHECK_DEBUG_TOKEN is set before initializeAppCheck()."
            )
          ),
      }),
      isTokenAutoRefreshEnabled: true,
    });

    devLog("[CivicLens] App Check initialized.");
    return appCheckInstance;
  }

  // Production path: reCAPTCHA v3
  if (RECAPTCHA_SITE_KEY && RECAPTCHA_SITE_KEY.trim().length > 0) {
    if (IS_DEV) {
      devLog("[CivicLens] App Check configuration detected (reCAPTCHA v3).");
    }
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY.trim()),
      isTokenAutoRefreshEnabled: true,
    });
    devLog("[CivicLens] App Check initialized.");
    return appCheckInstance;
  }

  console.error(
    "[CivicLens] App Check is NOT initialized: VITE_RECAPTCHA_SITE_KEY is missing in production. " +
      "Firebase AI Logic requests will fail with 401."
  );
  return null;
}

/**
 * Ensures App Check is initialized and can obtain a valid token before sending
 * a Firebase AI Logic request. Throws a clear, actionable error if token exchange fails.
 */
export async function verifyAppCheckReady(): Promise<void> {
  const instance = initCivicLensAppCheck();
  if (!instance) {
    throw new Error(
      IS_DEV
        ? "Firebase App Check is not initialized. Open the app at http://localhost:8080 or configure VITE_APP_CHECK_DEBUG=true and VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local."
        : "Firebase App Check is not configured for production (missing VITE_RECAPTCHA_SITE_KEY)."
    );
  }

  try {
    const result = await getToken(instance, false);
    if (!result?.token) {
      throw new Error("App Check returned an empty token.");
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);

    if (rawMsg.includes("randomUUID")) {
      throw new Error(
        "App Check could not generate a debug token because crypto.randomUUID is unavailable in this browser context. " +
          "Open the app at http://localhost:8080 or set a registered VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local."
      );
    }

    if (
      rawMsg.includes("403") ||
      rawMsg.includes("400") ||
      rawMsg.includes("appCheck/fetch-status-error") ||
      rawMsg.includes("exchangeDebugToken")
    ) {
      throw new Error(
        "App Check debug token was rejected by Firebase. Verify that your VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local " +
          "is registered in Firebase Console -> App Check -> Web App -> Manage debug tokens for project civiclens-ai-2d5b6."
      );
    }

    throw new Error(`Firebase App Check token error: ${rawMsg}`);
  }
}
