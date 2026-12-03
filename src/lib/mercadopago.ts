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

/**
 * Retorna `true` enquanto as credenciais reais do Mercado Pago ainda forem placeholders,
 * habilitando o Modo Simulação (Demo) para testes e apresentações locais.
 */
export function isMercadoPagoDemoMode(): boolean {
  return !isMercadoPagoConfigured() || isPlaceholder(process.env.MP_PLATFORM_ACCESS_TOKEN);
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

/* -------------------------------------------------------------------------- */
/*                     API de Pagamentos (/v1/payments)                        */
/* -------------------------------------------------------------------------- */

const MP_PAYMENTS_ENDPOINT = "https://api.mercadopago.com/v1/payments";

export interface MercadoPagoPaymentResponse {
  id: number | string;
  status: string;
  status_detail?: string;
  external_reference?: string;
  transaction_amount?: number;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
      ticket_url?: string;
    };
  };
}

export interface CreateMercadoPagoPaymentInput {
  producerId: string;
  orderId: string;
  amount: number;
  applicationFee: number;
  description: string;
  buyerEmail: string;
  buyerName: string;
  paymentMethod: "PIX" | "CREDIT_CARD";
  cardToken?: string;
  installments?: number;
  notificationUrl?: string;
}

export async function createMercadoPagoPayment(
  input: CreateMercadoPagoPaymentInput
): Promise<MercadoPagoPaymentResponse> {
  const accessToken = await getValidProducerToken(input.producerId);
  const nameParts = input.buyerName.trim().split(/\s+/);
  const firstName = nameParts[0] ?? input.buyerName;
  const lastName = nameParts.slice(1).join(" ") || firstName;

  const payload: Record<string, unknown> = {
    transaction_amount: Number(input.amount.toFixed(2)),
    description: input.description,
    external_reference: input.orderId,
    payer: {
      email: input.buyerEmail,
      first_name: firstName,
      last_name: lastName,
    },
  };

  if (input.applicationFee > 0) {
    payload.application_fee = Number(input.applicationFee.toFixed(2));
  }

  if (input.notificationUrl && input.notificationUrl.startsWith("https://")) {
    payload.notification_url = input.notificationUrl;
  }

  if (input.paymentMethod === "PIX") {
    payload.payment_method_id = "pix";
  } else {
    if (!input.cardToken) {
      throw new Error("Token do cartão não informado para pagamento em modo real.");
    }
    payload.token = input.cardToken;
    payload.installments = input.installments ?? 1;
  }

  const response = await fetch(MP_PAYMENTS_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": input.orderId,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoPaymentResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.id) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Erro ao criar pagamento no Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoPaymentResponse;
}

export async function getMercadoPagoPayment(
  paymentId: string,
  accessToken: string
): Promise<MercadoPagoPaymentResponse> {
  const response = await fetch(`${MP_PAYMENTS_ENDPOINT}/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoPaymentResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.id) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Erro ao consultar pagamento no Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoPaymentResponse;
}

/**
 * Gera um código Pix copia-e-cola e uma imagem SVG determinística de QR Code
 * para demonstrações locais no Modo Demo.
 */
export function buildDemoPixData(orderId: string, amount: number): {
  qrCode: string;
  qrCodeDataUrl: string;
} {
  const amountStr = amount.toFixed(2);
  const qrCode =
    `00020126580014br.gov.bcb.pix0136demo-${orderId.slice(0, 24)}` +
    `52040000530398654${String(amountStr.length).padStart(2, "0")}${amountStr}` +
    `5802BR5919INFOPRODUTOS DEMO6009SAO PAULO62070503***6304DEMO`;

  // Gera uma matriz 21x21 estilizada como QR Code a partir do hash do orderId
  const hash = createHash("sha256").update(orderId).digest();
  const size = 21;
  const rects: string[] = [];

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      let filled = false;
      if (isFinder(r, c)) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        filled =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const idx = r * size + c;
        const byte = hash[idx % hash.length];
        filled = ((byte >> (idx % 8)) & 1) === 1;
      }
      if (filled) {
        rects.push(`<rect x="${c + 2}" y="${r + 2}" width="1" height="1" fill="#0f172a"/>`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 4} ${size + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/>${rects.join("")}</svg>`;
  const qrCodeDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;

  return { qrCode, qrCodeDataUrl };
}

/* -------------------------------------------------------------------------- */
/*                  Assinaturas SaaS (/preapproval — Plano PRO)               */
/* -------------------------------------------------------------------------- */

const MP_PREAPPROVAL_ENDPOINT = "https://api.mercadopago.com/preapproval";

export interface MercadoPagoPreapprovalResponse {
  id: string;
  status: string;
  init_point?: string;
  sandbox_init_point?: string;
  external_reference?: string;
  payer_email?: string;
}

function getPlatformAccessToken(): string {
  const token = process.env.MP_PLATFORM_ACCESS_TOKEN?.trim();
  if (!token || isPlaceholder(token)) {
    throw new Error("MP_PLATFORM_ACCESS_TOKEN não configurado.");
  }
  return token;
}

export async function createMercadoPagoSubscription(input: {
  userId: string;
  payerEmail: string;
  backUrl: string;
  amount: number;
}): Promise<MercadoPagoPreapprovalResponse> {
  const token = getPlatformAccessToken();

  const response = await fetch(MP_PREAPPROVAL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      reason: "Assinatura Plano PRO — Infoprodutos",
      external_reference: input.userId,
      payer_email: input.payerEmail,
      back_url: input.backUrl,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: Number(input.amount.toFixed(2)),
        currency_id: "BRL",
      },
    }),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoPreapprovalResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.id) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Erro ao criar assinatura no Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoPreapprovalResponse;
}

export async function getMercadoPagoSubscription(
  preapprovalId: string
): Promise<MercadoPagoPreapprovalResponse> {
  const token = getPlatformAccessToken();

  const response = await fetch(
    `${MP_PREAPPROVAL_ENDPOINT}/${encodeURIComponent(preapprovalId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoPreapprovalResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.id) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Erro ao consultar assinatura no Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoPreapprovalResponse;
}

export async function cancelMercadoPagoSubscription(
  preapprovalId: string
): Promise<MercadoPagoPreapprovalResponse> {
  const token = getPlatformAccessToken();

  const response = await fetch(
    `${MP_PREAPPROVAL_ENDPOINT}/${encodeURIComponent(preapprovalId)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ status: "cancelled" }),
      cache: "no-store",
    }
  );

  const data = (await response.json().catch(() => null)) as
    | (Partial<MercadoPagoPreapprovalResponse> & { message?: string; error?: string })
    | null;

  if (!response.ok || !data?.id) {
    const detail = data?.message ?? data?.error ?? `HTTP ${response.status}`;
    throw new Error(`Erro ao cancelar assinatura no Mercado Pago: ${detail}`);
  }

  return data as MercadoPagoPreapprovalResponse;
}
