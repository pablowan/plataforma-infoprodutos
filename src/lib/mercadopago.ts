import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { prisma } from "@/lib/prisma";

const MP_AUTH_BASE_URL = "https://auth.mercadopago.com/authorization";
const MP_TOKEN_ENDPOINT = "https://api.mercadopago.com/oauth/token";

const CIPHER_ALGORITHM = "aes-256-gcm";
const CIPHER_VERSION = "v1";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;
const REFRESH_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 horas

export const MP_OAUTH_STATE_COOKIE = "mp_oauth_state";

export interface MercadoPagoOAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope?: string;
  user_id: number | string;
  refresh_token: string;
  public_key?: string;
  live_mode?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                Criptografia                                 */
/* -------------------------------------------------------------------------- */

function getEncryptionKey(): Buffer {
  const raw = process.env.MP_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error(
      "MP_ENCRYPTION_KEY não configurada. Defina uma chave secreta de 32 bytes no .env."
    );
  }

  // Aceita 64 chars hex (32 bytes exatos) diretamente; caso contrário deriva 32 bytes via SHA-256.
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  return createHash("sha256").update(raw, "utf8").digest();
}

/**
 * Criptografa um token com AES-256-GCM.
 * Formato armazenado: `v1:<ivHex>:<authTagHex>:<cipherHex>`.
 */
export function encryptToken(plainText: string): string {
  if (!plainText) {
    throw new Error("Não é possível criptografar um token vazio.");
  }

  const key = getEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER_ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${CIPHER_VERSION}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Descriptografa e valida integridade (auth tag) de um token cifrado com `encryptToken`.
 */
export function decryptToken(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== CIPHER_VERSION) {
    throw new Error("Formato de token criptografado inválido.");
  }

  const [, ivHex, authTagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES || encrypted.length === 0) {
    throw new Error("Payload de token criptografado corrompido.");
  }

  const key = getEncryptionKey();
  const decipher = createDecipheriv(CIPHER_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

/* -------------------------------------------------------------------------- */
/*                         Configuração & OAuth API                            */
/* -------------------------------------------------------------------------- */

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed.length === 0 ||
    trimmed.startsWith("seu_") ||
    trimmed.startsWith("sua_") ||
    trimmed.startsWith("replace_") ||
    trimmed.includes("CHANGE_ME")
  );
}

export function isMercadoPagoConfigured(): boolean {
  return (
    !isPlaceholder(process.env.MP_CLIENT_ID) &&
    !isPlaceholder(process.env.MP_CLIENT_SECRET) &&
    !isPlaceholder(process.env.MP_ENCRYPTION_KEY)
  );
}

export function getMercadoPagoRedirectUri(origin?: string): string {
  const configured = process.env.MP_REDIRECT_URI?.trim();
  if (configured && !isPlaceholder(configured)) {
    return configured;
  }
  const base = (origin ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/api/mercadopago/oauth/callback`;
}

export function buildMercadoPagoAuthUrl(state: string, origin?: string): string {
  const clientId = process.env.MP_CLIENT_ID?.trim();
  if (!clientId || isPlaceholder(clientId)) {
    throw new Error("MP_CLIENT_ID não configurado.");
  }

  const redirectUri = getMercadoPagoRedirectUri(origin);
  const url = new URL(MP_AUTH_BASE_URL);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("platform_id", "mp");
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", redirectUri);

  return url.toString();
}

async function requestOAuthToken(
  body: Record<string, string>
): Promise<MercadoPagoOAuthTokenResponse> {
  const clientId = process.env.MP_CLIENT_ID?.trim();
  const clientSecret = process.env.MP_CLIENT_SECRET?.trim();

  if (!clientId || isPlaceholder(clientId) || !clientSecret || isPlaceholder(clientSecret)) {
    throw new Error("Credenciais MP_CLIENT_ID / MP_CLIENT_SECRET não configuradas.");
  }

  const response = await fetch(MP_TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      ...body,
    }),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoOAuthTokenResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.access_token || !data?.refresh_token) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Falha na API OAuth do Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoOAuthTokenResponse;
}

export async function exchangeCodeForTokens(
  code: string,
  origin?: string
): Promise<MercadoPagoOAuthTokenResponse> {
  return requestOAuthToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: getMercadoPagoRedirectUri(origin),
  });
}

export async function refreshMercadoPagoTokens(
  refreshToken: string
): Promise<MercadoPagoOAuthTokenResponse> {
  return requestOAuthToken({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
}

/* -------------------------------------------------------------------------- */
/*                       Renovação Automática de Token                         */
/* -------------------------------------------------------------------------- */

/**
 * Retorna um `access_token` válido do produtor para chamadas de pagamento/split.
 * Se o token expirar em menos de 24 horas, renova automaticamente via `refresh_token`
 * e persiste os novos tokens criptografados no banco.
 */
export async function getValidProducerToken(producerId: string): Promise<string> {
  const producer = await prisma.user.findUnique({
    where: { id: producerId },
    select: {
      id: true,
      mpUserId: true,
      mpAccessToken: true,
      mpRefreshToken: true,
      mpTokenExpiresAt: true,
    },
  });

  if (!producer?.mpAccessToken) {
    throw new Error("Produtor não possui conta do Mercado Pago conectada.");
  }

  const expiresAtMs = producer.mpTokenExpiresAt?.getTime() ?? 0;
  const needsRefresh = expiresAtMs - Date.now() < REFRESH_THRESHOLD_MS;

  if (!needsRefresh) {
    return decryptToken(producer.mpAccessToken);
  }

  if (!producer.mpRefreshToken) {
    throw new Error(
      "Token do Mercado Pago próximo de expirar e sem refresh_token disponível. Reconecte a conta."
    );
  }

  const currentRefreshToken = decryptToken(producer.mpRefreshToken);
  const refreshed = await refreshMercadoPagoTokens(currentRefreshToken);

  const nextExpiresAt = new Date(
    Date.now() + Math.max(Number(refreshed.expires_in) || 0, 60) * 1000
  );

  await prisma.user.update({
    where: { id: producer.id },
    data: {
      mpUserId: refreshed.user_id ? String(refreshed.user_id) : producer.mpUserId,
      mpAccessToken: encryptToken(refreshed.access_token),
      mpRefreshToken: encryptToken(refreshed.refresh_token || currentRefreshToken),
      mpTokenExpiresAt: nextExpiresAt,
    },
  });

  return refreshed.access_token;
}
