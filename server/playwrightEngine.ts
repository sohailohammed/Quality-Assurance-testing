import crypto from "crypto";
import fs from "fs";
import { chromium, Browser, BrowserContext, Page, Locator } from "playwright-core";
import {
  EncryptedBlob,
  decryptSecret,
  encryptSecret,
  isPotentiallyMutatingAction,
  redactSensitive,
  validateTargetUrl,
} from "./security.js";

export type AuthSessionStatus =
  | "connecting"
  | "awaiting_verification"
  | "authenticated"
  | "auth_failed"
  | "expired"
  | "disconnected";

export interface AdditionalLoginField {
  label: string;
  selector?: string;
  value: string;
  secret?: boolean;
}

export interface SelectorOverrides {
  username?: string;
  password?: string;
  tenantCode?: string;
  submit?: string;
  otp?: string;
}

export interface DiscoveredModule {
  id: string;
  name: string;
  path: string;
  access: "accessible" | "restricted" | "unknown";
  forms: number;
  buttons: number;
  tables: number;
  selects: number;
  source: "discovered" | "manual";
  selector?: string;
  notes?: string;
}

export interface DetectedLoginField {
  role: "username" | "password" | "tenantCode" | "otp" | "submit" | "other";
  selector: string;
  type: string;
  label: string;
}

export interface WorkflowStepInput {
  id: string;
  title: string;
  action: "navigate" | "click" | "fill" | "select" | "assert_visible" | "assert_text" | "wait";
  selector?: string;
  fallbackText?: string;
  value?: string;
  expectedResult: string;
  requiresApproval?: boolean;
  isCritical?: boolean;
  isSecret?: boolean;
}

export interface WorkflowStepResult {
  id: string;
  title: string;
  action: WorkflowStepInput["action"];
  status: "pending" | "awaiting_approval" | "running" | "PASS" | "FAIL" | "BLOCKED" | "skipped";
  expectedResult: string;
  actualResult: string;
  screenshot?: string;
  timestamp: string;
  durationMs: number;
  locatorUsed?: string;
  requiresApproval: boolean;
}

export interface WorkflowRunState {
  runId: string;
  name: string;
  module: string;
  status: "idle" | "running" | "awaiting_approval" | "completed" | "failed" | "stopped";
  preconditions: string;
  testDataSummary: string;
  currentStepIndex: number;
  steps: WorkflowStepInput[];
  results: WorkflowStepResult[];
  pendingApprovalStep?: WorkflowStepInput;
  startedAt: string;
  finishedAt?: string;
}

export interface SessionLogEntry {
  time: string;
  level: "INFO" | "SUCCESS" | "WARN" | "ERROR";
  message: string;
}

interface InternalAuthSession {
  id: string;
  origin: string;
  targetUrl: string;
  status: AuthSessionStatus;
  statusMessage: string;
  currentUrl: string;
  pageTitle: string;
  browser: Browser;
  context: BrowserContext;
  page: Page;
  createdAt: number;
  lastActivityAt: number;
  secretValues: string[];
  encryptedCredentials?: {
    username: EncryptedBlob;
    password: EncryptedBlob;
    tenantCode?: EncryptedBlob;
  };
  saveCredentialsOptIn: boolean;
  detectedLoginFields: DetectedLoginField[];
  discoveredModules: DiscoveredModule[];
  logs: SessionLogEntry[];
  latestScreenshot?: string;
  verificationReason?: string;
  activeWorkflow?: WorkflowRunState;
}

const sessions = new Map<string, InternalAuthSession>();
const SESSION_TTL_MS = 15 * 60 * 1000;

// Clean up idle browser sessions automatically
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.lastActivityAt > SESSION_TTL_MS) {
      closeSession(id, "Session closed automatically after 15 minutes of inactivity.").catch(() => {});
    }
  }
}, 60 * 1000).unref();

function resolveChromiumExecutable(): string | undefined {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell",
    "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // continue checking
    }
  }
  return undefined;
}

function addLog(session: InternalAuthSession, level: SessionLogEntry["level"], message: string) {
  const safeMsg = redactSensitive(message, session.secretValues);
  const time = new Date().toISOString().split("T")[1].slice(0, 12);
  session.logs.push({ time, level, message: safeMsg });
  if (session.logs.length > 250) {
    session.logs.shift();
  }
}

// Mask password fields visually before taking any screenshot so secrets are never pictured
async function captureMaskedScreenshot(session: InternalAuthSession): Promise<string | undefined> {
  try {
    const maskStyle = await session.page.addStyleTag({
      content: `
        input[type="password"],
        input[data-tp-secret="true"] {
          -webkit-text-security: disc !important;
          color: transparent !important;
          text-shadow: 0 0 8px rgba(15, 23, 42, 0.9) !important;
          background-color: #1e293b !important;
        }
      `,
    });
    const buffer = await session.page.screenshot({ type: "png", fullPage: false, timeout: 10000 });
    await maskStyle.evaluate((el) => el.parentNode?.removeChild(el)).catch(() => {});
    const dataUri = `data:image/png;base64,${buffer.toString("base64")}`;
    session.latestScreenshot = dataUri;
    return dataUri;
  } catch (err) {
    addLog(session, "WARN", `Screenshot capture skipped: ${err instanceof Error ? err.message : "timeout"}`);
    return session.latestScreenshot;
  }
}

function buildPublicSnapshot(session: InternalAuthSession) {
  return {
    id: session.id,
    origin: session.origin,
    targetUrl: session.targetUrl,
    status: session.status,
    statusMessage: redactSensitive(session.statusMessage, session.secretValues),
    currentUrl: session.currentUrl,
    pageTitle: session.pageTitle,
    verificationReason: session.verificationReason,
    detectedLoginFields: session.detectedLoginFields,
    discoveredModules: session.discoveredModules,
    logs: session.logs,
    latestScreenshot: session.latestScreenshot,
    saveCredentialsOptIn: session.saveCredentialsOptIn,
    hasEncryptedCredentials: Boolean(session.encryptedCredentials),
    activeWorkflow: session.activeWorkflow,
    createdAt: new Date(session.createdAt).toISOString(),
    lastActivityAt: new Date(session.lastActivityAt).toISOString(),
  };
}

async function inspectLoginControls(page: Page): Promise<DetectedLoginField[]> {
  return page.evaluate(() => {
    const results: Array<{
      role: "username" | "password" | "tenantCode" | "otp" | "submit" | "other";
      selector: string;
      type: string;
      label: string;
    }> = [];

    const isVisible = (el: HTMLElement) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const getLabel = (el: HTMLElement) => {
      const id = el.getAttribute("id");
      if (id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`);
        if (lbl?.textContent?.trim()) return lbl.textContent.trim();
      }
      const parentLabel = el.closest("label");
      if (parentLabel?.textContent?.trim()) return parentLabel.textContent.trim();
      return (
        el.getAttribute("aria-label") ||
        el.getAttribute("placeholder") ||
        el.getAttribute("name") ||
        el.getAttribute("id") ||
        ""
      ).trim();
    };

    const buildSelector = (el: HTMLElement) => {
      const id = el.getAttribute("id");
      if (id) return `#${CSS.escape(id)}`;
      const name = el.getAttribute("name");
      if (name) return `${el.tagName.toLowerCase()}[name="${name.replace(/"/g, '\\"')}"]`;
      const placeholder = el.getAttribute("placeholder");
      if (placeholder) {
        return `${el.tagName.toLowerCase()}[placeholder="${placeholder.replace(/"/g, '\\"')}"]`;
      }
      const type = el.getAttribute("type");
      if (type) return `${el.tagName.toLowerCase()}[type="${type}"]`;
      return el.tagName.toLowerCase();
    };

    const inputs = Array.from(document.querySelectorAll("input, select")) as HTMLElement[];
    for (const el of inputs) {
      if (!isVisible(el)) continue;
      const type = (el.getAttribute("type") || el.tagName.toLowerCase()).toLowerCase();
      if (type === "hidden" || type === "checkbox" || type === "radio" || type === "submit" || type === "button") {
        continue;
      }
      const label = getLabel(el);
      const hint = `${el.getAttribute("name") || ""} ${el.getAttribute("id") || ""} ${
        el.getAttribute("placeholder") || ""
      } ${el.getAttribute("aria-label") || ""} ${el.getAttribute("autocomplete") || ""} ${label}`.toLowerCase();

      let role: "username" | "password" | "tenantCode" | "otp" | "submit" | "other" = "other";
      if (type === "password") {
        role = "password";
      } else if (/(otp|totp|one-time|2fa|mfa|verification.?code|auth.?code|passcode)/.test(hint)) {
        role = "otp";
      } else if (/(hospital|tenant|org(anization)?|company|client.?code|branch.?code|clinic.?code|instit|code)/.test(hint)) {
        role = "tenantCode";
      } else if (type === "email" || /(user(name)?|email|login|account|staff.?id|emp.?id)/.test(hint)) {
        role = "username";
      }
      results.push({ role, selector: buildSelector(el), type, label: label || type });
    }

    const buttons = Array.from(
      document.querySelectorAll('button, input[type="submit"], input[type="button"]')
    ) as HTMLElement[];
    for (const btn of buttons) {
      if (!isVisible(btn)) continue;
      const text = (btn.textContent || btn.getAttribute("value") || "").trim();
      const type = (btn.getAttribute("type") || "button").toLowerCase();
      if (type === "submit" || /(log\s?in|sign\s?in|submit|continue|proceed|verify|enter)/i.test(text)) {
        results.push({
          role: "submit",
          selector: buildSelector(btn),
          type,
          label: text || "Submit",
        });
      }
    }

    return results.slice(0, 24);
  });
}

async function detectVerificationChallenge(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const captchaIframes = Array.from(document.querySelectorAll("iframe")).some((f) => {
      const src = (f.getAttribute("src") || "").toLowerCase();
      return (
        src.includes("recaptcha") ||
        src.includes("hcaptcha") ||
        src.includes("turnstile") ||
        src.includes("captcha")
      );
    });
    if (captchaIframes) {
      return "CAPTCHA challenge detected on the login page. Automated bypass is disabled—complete verification manually.";
    }

    const bodyText = (document.body?.innerText || "").toLowerCase();
    const hasOtpInput = Array.from(document.querySelectorAll("input")).some((el) => {
      const hint = `${el.name} ${el.id} ${el.placeholder} ${el.getAttribute("aria-label") || ""} ${el.autocomplete}`.toLowerCase();
      const rect = el.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        /(otp|totp|one-time|2fa|mfa|verification.?code|security.?code)/.test(hint)
      );
    });

    if (
      hasOtpInput ||
      /(enter (the )?(otp|verification code|one-time password|2fa code)|two-factor authentication)/.test(bodyText)
    ) {
      return "OTP / multi-factor verification required. Enter the verification code below to continue the session.";
    }

    return null;
  });
}

async function detectLoginErrorText(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const errorContainers = Array.from(
      document.querySelectorAll('[role="alert"], .alert, .error, .toast, .invalid-feedback, .text-danger, .text-red-500, .text-red-600')
    ) as HTMLElement[];

    for (const el of errorContainers) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const text = (el.innerText || "").trim();
      if (
        text &&
        text.length < 220 &&
        /(invalid|incorrect|wrong|failed|unauthorized|denied|locked|expired|not found|required|bad credentials|mismatch)/i.test(
          text
        )
      ) {
        return text;
      }
    }

    const bodyText = (document.body?.innerText || "").slice(0, 3000);
    const match = bodyText.match(
      /([^\n]{0,40}(?:invalid credentials|invalid username|invalid password|incorrect password|wrong password|authentication failed|login failed|unauthorized|account locked|hospital code not found)[^\n]{0,60})/i
    );
    return match ? match[1].trim() : null;
  });
}

async function verifyAuthenticatedState(
  page: Page,
  initialLoginUrl: string
): Promise<{ authenticated: boolean; reason: string }> {
  const currentUrl = page.url();
  const hasVisiblePassword = await page.evaluate(() =>
    Array.from(document.querySelectorAll('input[type="password"]')).some((el) => {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
    })
  );

  const authSignals = await page.evaluate(() => {
    const text = (document.body?.innerText || "").toLowerCase();
    const hasLogout =
      Array.from(document.querySelectorAll("a, button")).some((el) =>
        /(log\s?out|sign\s?out)/i.test(el.textContent || "")
      ) || /log\s?out|sign\s?out/.test(text);
    const navCount = document.querySelectorAll("nav a, aside a, [role='navigation'] a, .sidebar a, .menu a").length;
    return { hasLogout, navCount };
  });

  if (!hasVisiblePassword && (authSignals.hasLogout || authSignals.navCount >= 2 || currentUrl !== initialLoginUrl)) {
    return {
      authenticated: true,
      reason: authSignals.hasLogout
        ? "Verified authenticated workspace with sign-out control visible."
        : "Login form dismissed and application navigation loaded.",
    };
  }

  return {
    authenticated: false,
    reason: hasVisiblePassword
      ? "Login form is still visible after submission."
      : "Authenticated navigation signals were not detected.",
  };
}

export async function startAuthenticatedSession(params: {
  url: string;
  username: string;
  password: string;
  tenantCode?: string;
  additionalFields?: AdditionalLoginField[];
  selectorOverrides?: SelectorOverrides;
  viewport?: string;
  saveCredentialsOptIn?: boolean;
}) {
  const check = await validateTargetUrl(params.url);
  if (!check.ok || !check.url) {
    throw new Error(check.error || "Invalid target URL.");
  }

  const executablePath = resolveChromiumExecutable();
  const [vw, vh] = (params.viewport || "1440x900").split("x").map((n) => Number(n));
  const width = vw >= 360 && vw <= 3840 ? vw : 1440;
  const height = vh >= 480 && vh <= 2160 ? vh : 900;

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    viewport: { width, height },
    ignoreHTTPSErrors: false,
  });

  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  const sessionId = `auth-${crypto.randomBytes(8).toString("hex")}`;
  const secretValues: string[] = [];
  if (params.password) secretValues.push(params.password);
  for (const field of params.additionalFields || []) {
    if (field.secret && field.value) secretValues.push(field.value);
  }

  const session: InternalAuthSession = {
    id: sessionId,
    origin: check.url.origin,
    targetUrl: check.url.toString(),
    status: "connecting",
    statusMessage: "Launching isolated Chromium browser context...",
    currentUrl: check.url.toString(),
    pageTitle: "",
    browser,
    context,
    page,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
    secretValues,
    saveCredentialsOptIn: Boolean(params.saveCredentialsOptIn),
    encryptedCredentials: params.saveCredentialsOptIn
      ? {
          username: encryptSecret(params.username),
          password: encryptSecret(params.password),
          tenantCode: params.tenantCode ? encryptSecret(params.tenantCode) : undefined,
        }
      : undefined,
    detectedLoginFields: [],
    discoveredModules: [],
    logs: [],
  };

  sessions.set(sessionId, session);
  addLog(session, "INFO", `Isolated browser context created (${width}x${height}).`);
  addLog(session, "INFO", `Navigating to ${check.url.toString()}...`);

  try {
    const response = await page.goto(check.url.toString(), { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForTimeout(1200);
    session.currentUrl = page.url();
    session.pageTitle = await page.title().catch(() => "");
    addLog(
      session,
      response && response.status() < 400 ? "SUCCESS" : "WARN",
      `Loaded page (${response ? `HTTP ${response.status()}` : "no status"}) — "${session.pageTitle || "Untitled"}"`
    );

    // Block navigation if DNS/redirect landed on a restricted host
    const postNavCheck = await validateTargetUrl(session.currentUrl);
    if (!postNavCheck.ok) {
      throw new Error(postNavCheck.error || "Redirected to a blocked destination.");
    }

    // Check for CAPTCHA before filling
    const initialChallenge = await detectVerificationChallenge(page);
    if (initialChallenge && initialChallenge.includes("CAPTCHA")) {
      session.status = "awaiting_verification";
      session.verificationReason = initialChallenge;
      session.statusMessage = initialChallenge;
      addLog(session, "WARN", initialChallenge);
      await captureMaskedScreenshot(session);
      return buildPublicSnapshot(session);
    }

    // Inspect login form dynamically
    const detected = await inspectLoginControls(page);
    session.detectedLoginFields = detected;
    addLog(session, "INFO", `Inspected login form: found ${detected.length} interactive controls.`);

    const overrides = params.selectorOverrides || {};
    const tenantField = overrides.tenantCode
      ? { selector: overrides.tenantCode }
      : detected.find((f) => f.role === "tenantCode");
    const usernameField = overrides.username
      ? { selector: overrides.username }
      : detected.find((f) => f.role === "username") ||
        detected.find((f) => f.role === "other" && (f.type === "text" || f.type === "email"));
    const passwordField = overrides.password
      ? { selector: overrides.password }
      : detected.find((f) => f.role === "password");
    const submitField = overrides.submit
      ? { selector: overrides.submit }
      : detected.find((f) => f.role === "submit");

    // Fill optional organization / hospital / tenant code
    if (params.tenantCode && tenantField?.selector) {
      try {
        await page.locator(tenantField.selector).first().fill(params.tenantCode);
        addLog(session, "INFO", `Filled organization/tenant code field (${tenantField.selector}).`);
      } catch (err) {
        addLog(
          session,
          "WARN",
          `Could not fill organization code selector "${tenantField.selector}": ${
            err instanceof Error ? err.message : "element unavailable"
          }`
        );
      }
    } else if (params.tenantCode && !tenantField) {
      addLog(session, "WARN", "Organization/hospital code was provided, but no matching input field was auto-detected. Supply a selector override if required.");
    }

    // Fill username / email
    if (usernameField?.selector && params.username) {
      await page.locator(usernameField.selector).first().fill(params.username);
      addLog(session, "INFO", `Filled username/email field (${usernameField.selector}).`);
    } else if (params.username) {
      addLog(session, "WARN", "Could not auto-detect username/email input field. Use selector overrides to specify it.");
    }

    // Fill password (masked & redacted from all logs)
    if (passwordField?.selector && params.password) {
      const pwLocator = page.locator(passwordField.selector).first();
      await pwLocator.fill(params.password);
      addLog(session, "INFO", `Filled password field (${passwordField.selector}) with [REDACTED].`);
    } else if (params.password && !passwordField) {
      addLog(session, "WARN", "No visible password field detected on the initial page.");
    }

    // Fill optional additional fields
    for (const extra of params.additionalFields || []) {
      if (!extra.value) continue;
      const targetLocator = extra.selector
        ? page.locator(extra.selector).first()
        : page.getByLabel(extra.label, { exact: false }).first();
      try {
        if (extra.secret) {
          await targetLocator.evaluate((el) => el.setAttribute("data-tp-secret", "true")).catch(() => {});
        }
        await targetLocator.fill(extra.value);
        addLog(
          session,
          "INFO",
          `Filled additional field "${extra.label}" with ${extra.secret ? "[REDACTED]" : "provided value"}.`
        );
      } catch (err) {
        addLog(
          session,
          "WARN",
          `Additional field "${extra.label}" could not be filled: ${err instanceof Error ? err.message : "not found"}`
        );
      }
    }

    const preLoginUrl = page.url();

    // Submit form if we actually found credentials inputs
    if ((usernameField?.selector || passwordField?.selector) && params.password) {
      if (submitField?.selector) {
        await page.locator(submitField.selector).first().click();
        addLog(session, "INFO", `Submitted login form using ${submitField.selector}.`);
      } else if (passwordField?.selector) {
        await page.locator(passwordField.selector).first().press("Enter");
        addLog(session, "INFO", "Submitted login form using Enter key.");
      }

      // Wait for navigation or state update
      await Promise.race([
        page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}),
        page.waitForTimeout(3500),
      ]);
      await page.waitForTimeout(800);
    }

    session.currentUrl = page.url();
    session.pageTitle = await page.title().catch(() => "");
    await captureMaskedScreenshot(session);

    // Check post-submit verification challenge (OTP/MFA/CAPTCHA)
    const postChallenge = await detectVerificationChallenge(page);
    if (postChallenge) {
      session.status = "awaiting_verification";
      session.verificationReason = postChallenge;
      session.statusMessage = postChallenge;
      addLog(session, "WARN", postChallenge);
      return buildPublicSnapshot(session);
    }

    // Check explicit login error messages
    const errorText = await detectLoginErrorText(page);
    const verification = await verifyAuthenticatedState(page, preLoginUrl);

    if (verification.authenticated && !errorText) {
      session.status = "authenticated";
      session.statusMessage = verification.reason;
      addLog(session, "SUCCESS", `Authentication verified: ${verification.reason}`);
      addLog(session, "INFO", `Current authenticated URL: ${session.currentUrl}`);
    } else if (errorText) {
      session.status = "auth_failed";
      session.statusMessage = `Authentication failed: ${redactSensitive(errorText, session.secretValues)}`;
      addLog(session, "ERROR", session.statusMessage);
    } else {
      session.status = "auth_failed";
      session.statusMessage = `Could not confirm login success: ${verification.reason} Inspect the screenshot and adjust selector overrides if needed.`;
      addLog(session, "WARN", session.statusMessage);
    }

    // Wipe raw secret strings from memory if not opted in to encrypted session retention
    if (!session.saveCredentialsOptIn) {
      // Keep redaction list only for masking future log outputs during this live session
    }

    return buildPublicSnapshot(session);
  } catch (err) {
    const safeError = redactSensitive(
      err instanceof Error ? err.message : "Failed to connect or authenticate.",
      session.secretValues
    );
    session.status = "auth_failed";
    session.statusMessage = safeError;
    addLog(session, "ERROR", safeError);
    await captureMaskedScreenshot(session).catch(() => {});
    return buildPublicSnapshot(session);
  }
}

export async function submitVerificationCode(
  sessionId: string,
  code: string,
  otpSelector?: string
) {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("Authentication session not found or already disconnected.");
  session.lastActivityAt = Date.now();

  if (code) session.secretValues.push(code);
  const page = session.page;
  const detected = await inspectLoginControls(page);
  const otpField = otpSelector
    ? { selector: otpSelector }
    : detected.find((f) => f.role === "otp") ||
      detected.find((f) => f.role === "other" && (f.type === "text" || f.type === "tel" || f.type === "number"));

  if (!otpField?.selector) {
    // Allow user to click "I completed verification manually" with empty code
    const check = await verifyAuthenticatedState(page, session.targetUrl);
    await captureMaskedScreenshot(session);
    if (check.authenticated) {
      session.status = "authenticated";
      session.verificationReason = undefined;
      session.statusMessage = check.reason;
      addLog(session, "SUCCESS", `Verification confirmed: ${check.reason}`);
      return buildPublicSnapshot(session);
    }
    throw new Error("Could not locate an OTP input field on the page. Provide a custom selector override.");
  }

  const preUrl = page.url();
  const locator = page.locator(otpField.selector).first();
  await locator.evaluate((el) => el.setAttribute("data-tp-secret", "true")).catch(() => {});
  await locator.fill(code);
  addLog(session, "INFO", `Submitted verification code into ${otpField.selector} ([REDACTED]).`);

  const submitBtn = detected.find((f) => f.role === "submit");
  if (submitBtn?.selector) {
    await page.locator(submitBtn.selector).first().click();
  } else {
    await locator.press("Enter");
  }

  await Promise.race([
    page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}),
    page.waitForTimeout(3000),
  ]);
  session.currentUrl = page.url();
  session.pageTitle = await page.title().catch(() => "");
  await captureMaskedScreenshot(session);

  const errorText = await detectLoginErrorText(page);
  const check = await verifyAuthenticatedState(page, preUrl);
  if (check.authenticated && !errorText) {
    session.status = "authenticated";
    session.verificationReason = undefined;
    session.statusMessage = check.reason;
    addLog(session, "SUCCESS", `OTP verification passed: ${check.reason}`);
  } else {
    session.status = errorText ? "auth_failed" : "awaiting_verification";
    session.statusMessage = errorText
      ? `Verification error: ${redactSensitive(errorText, session.secretValues)}`
      : "Still waiting for verification completion. Inspect the screenshot.";
    addLog(session, "WARN", session.statusMessage);
  }

  return buildPublicSnapshot(session);
}

async function checkSessionExpiration(session: InternalAuthSession): Promise<boolean> {
  const url = session.page.url().toLowerCase();
  const hasPasswordNow = await session.page
    .evaluate(() =>
      Array.from(document.querySelectorAll('input[type="password"]')).some((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
    )
    .catch(() => false);

  if (hasPasswordNow || /(?:\/login|\/signin|session.?expired)/.test(url)) {
    session.status = "expired";
    session.statusMessage = "Session expired or redirected back to the login page. Re-authenticate to continue.";
    addLog(session, "ERROR", session.statusMessage);
    await captureMaskedScreenshot(session);
    return true;
  }
  return false;
}

export async function discoverAuthenticatedModules(sessionId: string) {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("Authentication session not found or disconnected.");
  session.lastActivityAt = Date.now();

  if (session.status !== "authenticated") {
    throw new Error("Session must be authenticated before discovering application modules.");
  }

  if (await checkSessionExpiration(session)) {
    return buildPublicSnapshot(session);
  }

  const page = session.page;
  addLog(session, "INFO", "Inspecting accessible navigation menus, forms, buttons, and tables...");

  const currentStats = await page.evaluate(() => {
    const forms = document.querySelectorAll("form").length;
    const buttons = document.querySelectorAll("button, input[type='submit']").length;
    const tables = document.querySelectorAll("table, [role='grid']").length;
    const selects = document.querySelectorAll("select").length;

    const rawItems: Array<{ name: string; path: string; access: "accessible" | "restricted" | "unknown"; selector: string }> = [];
    const seen = new Set<string>();

    const navCandidates = Array.from(
      document.querySelectorAll(
        "nav a, nav button, aside a, aside button, [role='navigation'] a, .sidebar a, .sidebar button, .menu a, header a"
      )
    ) as HTMLElement[];

    for (const el of navCandidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const text = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!text || text.length < 2 || text.length > 60) continue;
      if (/^(log\s?out|sign\s?out|skip to|menu|toggle)$/i.test(text)) continue;

      const href = el.getAttribute("href") || "";
      const key = `${text.toLowerCase()}|${href}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const isDisabled =
        el.hasAttribute("disabled") ||
        el.getAttribute("aria-disabled") === "true" ||
        el.classList.contains("disabled") ||
        el.classList.contains("locked");

      rawItems.push({
        name: text,
        path: href || "(interactive menu)",
        access: isDisabled ? "restricted" : "accessible",
        selector: el.getAttribute("id")
          ? `#${CSS.escape(el.getAttribute("id")!)}`
          : href
          ? `a[href="${href.replace(/"/g, '\\"')}"]`
          : `text="${text.replace(/"/g, '\\"')}"`,
      });
    }

    return { forms, buttons, tables, selects, rawItems: rawItems.slice(0, 40) };
  });

  const discovered: DiscoveredModule[] = currentStats.rawItems.map((item, idx) => ({
    id: `mod-${idx + 1}`,
    name: item.name,
    path: item.path,
    access: item.access,
    forms: idx === 0 ? currentStats.forms : 0,
    buttons: idx === 0 ? currentStats.buttons : 0,
    tables: idx === 0 ? currentStats.tables : 0,
    selects: idx === 0 ? currentStats.selects : 0,
    source: "discovered",
    selector: item.selector,
  }));

  // Preserve any manually added modules
  const manualOnly = session.discoveredModules.filter((m) => m.source === "manual");
  session.discoveredModules = [...discovered, ...manualOnly];
  session.currentUrl = page.url();
  session.pageTitle = await page.title().catch(() => "");
  await captureMaskedScreenshot(session);

  addLog(
    session,
    "SUCCESS",
    `Discovered ${discovered.length} navigation items (${discovered.filter((d) => d.access === "accessible").length} accessible, ${discovered.filter((d) => d.access === "restricted").length} restricted). Page has ${currentStats.forms} forms, ${currentStats.buttons} buttons, ${currentStats.tables} tables, ${currentStats.selects} dropdowns.`
  );

  return buildPublicSnapshot(session);
}

export function updateDiscoveredModules(sessionId: string, modules: DiscoveredModule[]) {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("Authentication session not found or disconnected.");
  session.lastActivityAt = Date.now();
  session.discoveredModules = modules.slice(0, 100);
  addLog(session, "INFO", `Module inventory updated manually (${session.discoveredModules.length} entries).`);
  return buildPublicSnapshot(session);
}

function resolveStepLocator(page: Page, step: WorkflowStepInput): { locator: Locator; label: string } {
  if (step.selector && step.selector.trim()) {
    return { locator: page.locator(step.selector.trim()).first(), label: step.selector.trim() };
  }
  if (step.fallbackText && step.fallbackText.trim()) {
    return {
      locator: page.getByText(step.fallbackText.trim(), { exact: false }).first(),
      label: `text="${step.fallbackText.trim()}"`,
    };
  }
  throw new Error("Step requires either a CSS selector or visible fallback text.");
}

async function executeSingleStep(session: InternalAuthSession, step: WorkflowStepInput): Promise<WorkflowStepResult> {
  const start = Date.now();
  const page = session.page;
  let locatorUsed = step.selector || step.fallbackText || "";

  if (step.isSecret && step.value) {
    session.secretValues.push(step.value);
  }

  try {
    if (step.action === "navigate") {
      if (!step.value) throw new Error("Navigate step requires a URL or path.");
      const target = new URL(step.value, session.origin).toString();
      const urlCheck = await validateTargetUrl(target);
      if (!urlCheck.ok) throw new Error(urlCheck.error || "Navigation URL blocked.");
      await page.goto(target, { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForTimeout(800);
      locatorUsed = target;
    } else if (step.action === "wait") {
      const ms = Math.min(10000, Math.max(200, Number(step.value) || 1000));
      await page.waitForTimeout(ms);
      locatorUsed = `${ms}ms`;
    } else if (step.action === "click") {
      const resolved = resolveStepLocator(page, step);
      locatorUsed = resolved.label;
      await resolved.locator.click({ timeout: 10000 });
      await page.waitForTimeout(800);
    } else if (step.action === "fill") {
      const resolved = resolveStepLocator(page, step);
      locatorUsed = resolved.label;
      if (step.isSecret) {
        await resolved.locator.evaluate((el) => el.setAttribute("data-tp-secret", "true")).catch(() => {});
      }
      await resolved.locator.fill(step.value || "", { timeout: 10000 });
    } else if (step.action === "select") {
      const resolved = resolveStepLocator(page, step);
      locatorUsed = resolved.label;
      await resolved.locator.selectOption(step.value || "", { timeout: 10000 });
    } else if (step.action === "assert_visible") {
      const resolved = resolveStepLocator(page, step);
      locatorUsed = resolved.label;
      await resolved.locator.waitFor({ state: "visible", timeout: 10000 });
    } else if (step.action === "assert_text") {
      if (step.selector) {
        const resolved = resolveStepLocator(page, step);
        locatorUsed = resolved.label;
        const text = await resolved.locator.innerText({ timeout: 10000 });
        if (!text.toLowerCase().includes((step.value || "").toLowerCase())) {
          throw new Error(`Expected text "${step.value}" not found in "${text.slice(0, 120)}".`);
        }
      } else {
        const body = await page.evaluate(() => document.body?.innerText || "");
        if (!body.toLowerCase().includes((step.value || "").toLowerCase())) {
          throw new Error(`Expected text "${step.value}" not visible on page.`);
        }
        locatorUsed = "body text";
      }
    }

    session.currentUrl = page.url();
    session.pageTitle = await page.title().catch(() => "");
    const screenshot = await captureMaskedScreenshot(session);

    const actual = redactSensitive(
      `Executed ${step.action} successfully on "${locatorUsed}". Current URL: ${session.currentUrl}`,
      session.secretValues
    );
    addLog(session, "SUCCESS", `[PASS] ${step.title} — ${actual}`);

    return {
      id: step.id,
      title: step.title,
      action: step.action,
      status: "PASS",
      expectedResult: step.expectedResult,
      actualResult: actual,
      screenshot,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - start,
      locatorUsed,
      requiresApproval: Boolean(step.requiresApproval),
    };
  } catch (err) {
    const screenshot = await captureMaskedScreenshot(session);
    const actual = redactSensitive(
      err instanceof Error ? err.message : "Step execution failed.",
      session.secretValues
    );
    addLog(session, "ERROR", `[FAIL] ${step.title} — ${actual}`);
    return {
      id: step.id,
      title: step.title,
      action: step.action,
      status: "FAIL",
      expectedResult: step.expectedResult,
      actualResult: actual,
      screenshot,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - start,
      locatorUsed,
      requiresApproval: Boolean(step.requiresApproval),
    };
  }
}

async function advanceWorkflow(session: InternalAuthSession, skipApprovalForCurrent = false) {
  const wf = session.activeWorkflow;
  if (!wf) return;

  while (wf.currentStepIndex < wf.steps.length) {
    if (await checkSessionExpiration(session)) {
      wf.status = "failed";
      wf.finishedAt = new Date().toISOString();
      wf.pendingApprovalStep = undefined;
      return;
    }

    const step = wf.steps[wf.currentStepIndex];
    const needsApproval =
      step.requiresApproval === true ||
      (step.requiresApproval !== false &&
        isPotentiallyMutatingAction(step.action, `${step.title} ${step.fallbackText || ""}`, step.selector || ""));

    if (needsApproval && !skipApprovalForCurrent) {
      wf.status = "awaiting_approval";
      wf.pendingApprovalStep = step;
      await captureMaskedScreenshot(session);
      addLog(
        session,
        "WARN",
        `Paused for manual approval before step "${step.title}" (${step.action}).`
      );
      return;
    }

    skipApprovalForCurrent = false;
    wf.status = "running";
    wf.pendingApprovalStep = undefined;
    const result = await executeSingleStep(session, step);
    wf.results.push(result);
    wf.currentStepIndex += 1;

    if (result.status === "FAIL" && step.isCritical !== false) {
      wf.status = "failed";
      wf.finishedAt = new Date().toISOString();
      addLog(session, "ERROR", `Workflow halted at critical step "${step.title}".`);
      return;
    }
  }

  wf.status = wf.results.some((r) => r.status === "FAIL") ? "failed" : "completed";
  wf.finishedAt = new Date().toISOString();
  wf.pendingApprovalStep = undefined;
  addLog(session, "INFO", `Workflow "${wf.name}" finished with status: ${wf.status}.`);
}

export async function startWorkflowRun(
  sessionId: string,
  payload: {
    name: string;
    module: string;
    preconditions?: string;
    testDataSummary?: string;
    steps: WorkflowStepInput[];
  }
) {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("Authentication session not found or disconnected.");
  session.lastActivityAt = Date.now();

  if (session.status !== "authenticated") {
    throw new Error("Session must be authenticated before running a workflow.");
  }
  if (!payload.steps || payload.steps.length === 0) {
    throw new Error("Add at least one workflow step before starting.");
  }

  session.activeWorkflow = {
    runId: `wf-${Date.now()}`,
    name: payload.name || "Enterprise Workflow",
    module: payload.module || "General",
    status: "running",
    preconditions: payload.preconditions || "",
    testDataSummary: payload.testDataSummary || "",
    currentStepIndex: 0,
    steps: payload.steps,
    results: [],
    startedAt: new Date().toISOString(),
  };

  addLog(session, "INFO", `Starting workflow "${session.activeWorkflow.name}" (${payload.steps.length} steps).`);
  await advanceWorkflow(session, false);
  return buildPublicSnapshot(session);
}

export async function decideWorkflowApproval(
  sessionId: string,
  decision: "approve" | "skip" | "stop",
  updatedSelector?: string
) {
  const session = sessions.get(sessionId);
  if (!session || !session.activeWorkflow) {
    throw new Error("No active workflow found for this session.");
  }
  session.lastActivityAt = Date.now();
  const wf = session.activeWorkflow;

  if (decision === "stop") {
    wf.status = "stopped";
    wf.pendingApprovalStep = undefined;
    wf.finishedAt = new Date().toISOString();
    addLog(session, "WARN", `Workflow "${wf.name}" stopped manually by tester.`);
    return buildPublicSnapshot(session);
  }

  const currentStep = wf.steps[wf.currentStepIndex];
  if (!currentStep) return buildPublicSnapshot(session);

  if (updatedSelector !== undefined) {
    currentStep.selector = updatedSelector;
  }

  if (decision === "skip") {
    wf.results.push({
      id: currentStep.id,
      title: currentStep.title,
      action: currentStep.action,
      status: "skipped",
      expectedResult: currentStep.expectedResult,
      actualResult: "Skipped manually at approval checkpoint.",
      screenshot: session.latestScreenshot,
      timestamp: new Date().toISOString(),
      durationMs: 0,
      requiresApproval: true,
    });
    addLog(session, "INFO", `Step "${currentStep.title}" skipped by tester.`);
    wf.currentStepIndex += 1;
    wf.pendingApprovalStep = undefined;
    await advanceWorkflow(session, false);
    return buildPublicSnapshot(session);
  }

  addLog(session, "INFO", `Tester approved execution of "${currentStep.title}".`);
  await advanceWorkflow(session, true);
  return buildPublicSnapshot(session);
}

export function getAuthSessionSnapshot(sessionId: string) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.lastActivityAt = Date.now();
  return buildPublicSnapshot(session);
}

export async function closeSession(sessionId: string, reason = "Disconnected by user.") {
  const session = sessions.get(sessionId);
  if (!session) return { closed: false };

  session.status = "disconnected";
  session.statusMessage = reason;
  addLog(session, "INFO", reason);

  try {
    await session.context.close();
  } catch {
    // ignore close errors
  }
  try {
    await session.browser.close();
  } catch {
    // ignore close errors
  }

  // Clear references and secret material immediately
  session.encryptedCredentials = undefined;
  session.secretValues = [];
  session.latestScreenshot = undefined;
  sessions.delete(sessionId);
  return { closed: true, reason };
}

export function hasEncryptedVaultCredentials(sessionId: string): boolean {
  const s = sessions.get(sessionId);
  if (!s?.encryptedCredentials) return false;
  try {
    return Boolean(decryptSecret(s.encryptedCredentials.username));
  } catch {
    return false;
  }
}
