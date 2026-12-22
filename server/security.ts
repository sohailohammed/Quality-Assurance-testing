import crypto from "crypto";
import dns from "dns/promises";
import net from "net";

// Ephemeral AES-256-GCM key unless CREDENTIAL_VAULT_KEY is explicitly configured in env.
// Never hardcoded, never persisted to disk.
const VAULT_KEY: Buffer = (() => {
  const raw = process.env.CREDENTIAL_VAULT_KEY;
  if (raw && raw.length >= 16) {
    return crypto.createHash("sha256").update(raw).digest();
  }
  return crypto.randomBytes(32);
})();

export interface EncryptedBlob {
  iv: string;
  tag: string;
  ciphertext: string;
}

export function encryptSecret(plaintext: string): EncryptedBlob {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", VAULT_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

export function decryptSecret(blob: EncryptedBlob): string {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    VAULT_KEY,
    Buffer.from(blob.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(blob.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(blob.ciphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA
  if (normalized.startsWith("fe80")) return true; // Link-local
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) return isPrivateIPv4(v4);
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 4) return isPrivateIPv4(ip);
  if (kind === 6) return isPrivateIPv6(ip);
  return true;
}

export async function validateTargetUrl(rawUrl: string): Promise<{ ok: boolean; url?: URL; error?: string }> {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { ok: false, error: "Application URL is required." };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Enter a valid URL starting with https:// or http://." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "Only http:// and https:// URLs are supported." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname === "metadata.google.internal" ||
    hostname === "0.0.0.0"
  ) {
    return { ok: false, error: "Local and internal network addresses are blocked for security." };
  }

  if (net.isIP(hostname) && isBlockedIp(hostname)) {
    return { ok: false, error: "Private, loopback, and link-local IP addresses are blocked." };
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (addresses.length === 0) {
      return { ok: false, error: `Could not resolve hostname "${hostname}".` };
    }
    for (const entry of addresses) {
      if (isBlockedIp(entry.address)) {
        return { ok: false, error: "Resolved target address belongs to a restricted private network." };
      }
    }
  } catch {
    // Allow DNS failures to surface cleanly when Playwright reports navigation failure,
    // except explicitly blocked hosts already caught above.
    return { ok: false, error: `Unable to resolve host "${hostname}". Check the URL and network access.` };
  }

  return { ok: true, url: parsed };
}

export function redactSensitive(text: string, secrets: string[] = []): string {
  if (!text) return "";
  let output = String(text);

  // Redact explicit user-supplied secrets (passwords, OTPs, custom secret fields)
  for (const secret of secrets) {
    if (secret && secret.length >= 2) {
      output = output.split(secret).join("[REDACTED]");
    }
  }

  // Redact common token/credential patterns
  output = output.replace(/(bearer\s+)[A-Za-z0-9._\-~+/]+=*/gi, "$1[REDACTED]");
  output = output.replace(
    /((?:password|passwd|pwd|secret|token|authorization|cookie|set-cookie|api[_-]?key|otp|passcode)\s*[:=]\s*["']?)([^"'\s,;]+)/gi,
    "$1[REDACTED]"
  );
  output = output.replace(/(eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})/g, "[REDACTED_JWT]");

  return output;
}

const MUTATING_KEYWORDS = [
  "delete",
  "remove",
  "destroy",
  "submit",
  "save",
  "create",
  "add ",
  "insert",
  "update",
  "modify",
  "edit",
  "approve",
  "reject",
  "pay",
  "payment",
  "invoice",
  "bill",
  "charge",
  "refund",
  "transfer",
  "complete",
  "confirm",
  "finalize",
  "discharge",
  "admit",
  "check in",
  "checkin",
  "post ",
  "book",
  "indent",
  "issue",
  "dispense",
  "order",
];

export function isPotentiallyMutatingAction(actionType: string, label: string, selector = ""): boolean {
  if (actionType === "submit") return true;
  const combined = `${label} ${selector}`.toLowerCase();
  return MUTATING_KEYWORDS.some((kw) => combined.includes(kw));
}

export function isUnsafeOriginEscape(targetHref: string, baseOrigin: string): boolean {
  if (!targetHref) return false;
  try {
    const resolved = new URL(targetHref, baseOrigin);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return true;
    return resolved.origin !== baseOrigin;
  } catch {
    return true;
  }
}

export function sanitizeFilename(name: string): string {
  return String(name || "report")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .slice(0, 80);
}
