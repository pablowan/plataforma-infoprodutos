import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export interface UploadFileInput {
  data: Buffer | Uint8Array;
  fileName: string;
  mimeType: string;
  /** Subpasta para isolamento multi-tenant, ex.: `products/<producerId>` */
  folder?: string;
}

export interface UploadFileResult {
  key: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export interface StorageProvider {
  upload(input: UploadFileInput): Promise<UploadFileResult>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
  getSignedDownloadUrl(key: string, expiresInSeconds?: number): Promise<string>;
}

export const ALLOWED_MIME_TYPES = new Set<string>([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/epub+zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "video/mp4",
  "audio/mpeg",
]);

const DEFAULT_MAX_FILE_SIZE_MB = 100;

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".epub": "application/epub+zip",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
};

/**
 * Navegadores (especialmente no Windows) às vezes enviam MIME vazio ou genérico.
 * Nesses casos inferimos o tipo pela extensão do arquivo.
 */
export function resolveMimeType(fileName: string, mimeType?: string | null): string {
  const normalized = (mimeType ?? "").split(";")[0].trim().toLowerCase();
  if (normalized && normalized !== "application/octet-stream") return normalized;
  const ext = path.extname(fileName).toLowerCase();
  return EXTENSION_MIME_MAP[ext] ?? (normalized || "application/octet-stream");
}

/**
 * Extrai a chave de armazenamento de uma URL pública gerada pelo provider
 * (`/uploads/<key>` localmente ou `<S3_PUBLIC_URL>/<key>` em produção).
 */
export function getStorageKeyFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/uploads/")) return url.slice("/uploads/".length);
  const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/+$/, "");
  if (publicBase && url.startsWith(`${publicBase}/`)) return url.slice(publicBase.length + 1);
  return null;
}

export function getMaxFileSizeBytes(): number {
  const configuredMb = Number(process.env.STORAGE_MAX_FILE_SIZE_MB);
  const mb =
    Number.isFinite(configuredMb) && configuredMb > 0
      ? configuredMb
      : DEFAULT_MAX_FILE_SIZE_MB;
  return Math.floor(mb * 1024 * 1024);
}

export const MAX_FILE_SIZE_BYTES = getMaxFileSizeBytes();

/**
 * Normaliza o nome de arquivo removendo separadores de caminho e caracteres inseguros,
 * preservando a extensão original.
 */
export function sanitizeFileName(name: string): string {
  const baseName = path.basename(name).trim();
  const parsed = path.parse(baseName);

  const safeStem = parsed.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  const safeExt = parsed.ext.replace(/[^a-zA-Z0-9.]/g, "").toLowerCase();
  const finalStem = safeStem || "arquivo";

  return `${finalStem}${safeExt}`;
}

/**
 * Normaliza o prefixo de pasta (ex.: `products/user_123`) evitando path traversal.
 */
export function sanitizeFolder(folder?: string): string {
  if (!folder) return "";

  const segments = folder
    .replace(/\\/g, "/")
    .split("/")
    .map((segment) =>
      segment
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "")
    )
    .filter((segment) => segment.length > 0 && segment !== "." && segment !== "..");

  return segments.join("/");
}

/**
 * Valida tipo MIME e tamanho antes de persistir o arquivo.
 */
export function validateUploadInput(input: UploadFileInput): void {
  const normalizedMime = input.mimeType.split(";")[0].trim().toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    throw new Error(
      `Tipo de arquivo não permitido: "${input.mimeType}".`
    );
  }

  const maxBytes = getMaxFileSizeBytes();
  if (input.data.byteLength === 0) {
    throw new Error("Não é permitido enviar um arquivo vazio.");
  }

  if (input.data.byteLength > maxBytes) {
    throw new Error(
      `Arquivo excede o limite máximo de ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }
}

function normalizeStorageKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = cleaned.split("/").filter(Boolean);

  if (segments.length === 0 || segments.some((s) => s === "." || s === "..")) {
    throw new Error(`Chave de armazenamento inválida: "${key}".`);
  }

  return segments.join("/");
}

/**
 * Provedor de armazenamento local em `public/uploads` para desenvolvimento.
 */
export class LocalStorageProvider implements StorageProvider {
  private readonly baseDir: string;

  constructor(baseDir = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads")) {
    this.baseDir = path.resolve(/*turbopackIgnore: true*/ baseDir);
  }

  private resolveSafePath(key: string): string {
    const normalizedKey = normalizeStorageKey(key);
    const targetPath = path.resolve(/*turbopackIgnore: true*/ this.baseDir, normalizedKey);
    const basePrefix = this.baseDir.endsWith(path.sep)
      ? this.baseDir
      : `${this.baseDir}${path.sep}`;

    if (!targetPath.startsWith(basePrefix)) {
      throw new Error("Tentativa de acesso fora do diretório de uploads.");
    }

    return targetPath;
  }

  async upload(input: UploadFileInput): Promise<UploadFileResult> {
    validateUploadInput(input);

    const cleanFileName = sanitizeFileName(input.fileName);
    const cleanFolder = sanitizeFolder(input.folder);
    const uniqueName = `${randomUUID()}-${cleanFileName}`;
    const key = cleanFolder ? `${cleanFolder}/${uniqueName}` : uniqueName;

    const targetPath = this.resolveSafePath(key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, Buffer.from(input.data));

    return {
      key,
      url: this.getPublicUrl(key),
      fileName: cleanFileName,
      fileSize: input.data.byteLength,
      mimeType: input.mimeType,
    };
  }

  async delete(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    await fs.rm(targetPath, { force: true });
  }

  getPublicUrl(key: string): string {
    const normalizedKey = normalizeStorageKey(key);
    return `/uploads/${normalizedKey}`;
  }

  async getSignedDownloadUrl(key: string): Promise<string> {
    // Em produção com R2/S3, gera URL pré-assinada temporária.
    // Localmente retorna o caminho servido por `public/uploads` (ou rota autenticada de download).
    return this.getPublicUrl(key);
  }
}

export interface S3StorageConfig {
  endpoint?: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl?: string;
}

/**
 * Adaptador estruturado para Cloudflare R2 / AWS S3 em produção.
 *
 * Para ativar em produção:
 * 1. Instale `@aws-sdk/client-s3` e `@aws-sdk/s3-request-presigner`.
 * 2. Configure `STORAGE_PROVIDER="s3"` e as variáveis `S3_*` no `.env`.
 * 3. Implemente os comandos `PutObjectCommand`, `DeleteObjectCommand` e `GetObjectCommand` abaixo.
 */
export class S3CompatibleStorageProvider implements StorageProvider {
  private readonly config: S3StorageConfig;

  constructor(config?: Partial<S3StorageConfig>) {
    this.config = {
      endpoint: config?.endpoint ?? process.env.S3_ENDPOINT,
      region: config?.region ?? process.env.S3_REGION ?? "auto",
      bucket: config?.bucket ?? process.env.S3_BUCKET ?? "",
      accessKeyId: config?.accessKeyId ?? process.env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey:
        config?.secretAccessKey ?? process.env.S3_SECRET_ACCESS_KEY ?? "",
      publicUrl: config?.publicUrl ?? process.env.S3_PUBLIC_URL,
    };

    if (!this.config.bucket || !this.config.accessKeyId || !this.config.secretAccessKey) {
      throw new Error(
        "Configuração S3/R2 incompleta. Defina S3_BUCKET, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY."
      );
    }
  }

  async upload(input: UploadFileInput): Promise<UploadFileResult> {
    validateUploadInput(input);
    const cleanFileName = sanitizeFileName(input.fileName);
    const cleanFolder = sanitizeFolder(input.folder);
    const key = cleanFolder
      ? `${cleanFolder}/${randomUUID()}-${cleanFileName}`
      : `${randomUUID()}-${cleanFileName}`;

    throw new Error(
      `S3CompatibleStorageProvider não conectado para upload da chave "${key}". Instale @aws-sdk/client-s3 e implemente PutObjectCommand.`
    );
  }

  async delete(key: string): Promise<void> {
    const normalizedKey = normalizeStorageKey(key);
    throw new Error(
      `S3CompatibleStorageProvider não conectado para exclusão da chave "${normalizedKey}". Instale @aws-sdk/client-s3 e implemente DeleteObjectCommand.`
    );
  }

  getPublicUrl(key: string): string {
    const normalizedKey = normalizeStorageKey(key);
    if (this.config.publicUrl) {
      return `${this.config.publicUrl.replace(/\/+$/, "")}/${normalizedKey}`;
    }
    if (this.config.endpoint) {
      return `${this.config.endpoint.replace(/\/+$/, "")}/${this.config.bucket}/${normalizedKey}`;
    }
    return `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${normalizedKey}`;
  }

  async getSignedDownloadUrl(
    key: string,
    expiresInSeconds = 300
  ): Promise<string> {
    const normalizedKey = normalizeStorageKey(key);
    throw new Error(
      `S3CompatibleStorageProvider não conectado para URL assinada de "${normalizedKey}" (expiração: ${expiresInSeconds}s). Instale @aws-sdk/s3-request-presigner.`
    );
  }
}

let cachedProvider: StorageProvider | null = null;
let cachedProviderType: string | null = null;

export function getStorageProvider(): StorageProvider {
  const providerType = (process.env.STORAGE_PROVIDER ?? "local").toLowerCase();

  if (cachedProvider && cachedProviderType === providerType) {
    return cachedProvider;
  }

  if (providerType === "s3" || providerType === "r2") {
    cachedProvider = new S3CompatibleStorageProvider();
  } else if (providerType === "local") {
    cachedProvider = new LocalStorageProvider();
  } else {
    throw new Error(
      `STORAGE_PROVIDER inválido: "${providerType}". Use "local" ou "s3".`
    );
  }

  cachedProviderType = providerType;
  return cachedProvider;
}

export const storage: StorageProvider = {
  upload: (input) => getStorageProvider().upload(input),
  delete: (key) => getStorageProvider().delete(key),
  getPublicUrl: (key) => getStorageProvider().getPublicUrl(key),
  getSignedDownloadUrl: (key, expiresInSeconds) =>
    getStorageProvider().getSignedDownloadUrl(key, expiresInSeconds),
};
