"use client";

import type { ContentType } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  FileIcon,
  TextIcon,
  TrashIcon,
  UploadIcon,
  VideoIcon,
} from "@/components/icons";
import { Card, buttonStyles } from "@/components/ui/dashboard";
import { FormAlert } from "@/components/ui/field";
import { formatBytes } from "@/lib/format";
import { uploadFiles } from "@/lib/upload-client";
import {
  addFileContentsAction,
  addTextContentAction,
  addVideoContentAction,
  deleteContentAction,
  moveContentAction,
} from "../actions";

export type ProductContentItem = {
  id: string;
  title: string;
  type: ContentType;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  textContent: string | null;
  orderIndex: number;
};

type AddTab = "FILE" | "VIDEO_EMBED" | "TEXT";

const TYPE_META: Record<ContentType, { label: string; badgeClass: string }> = {
  FILE: { label: "Arquivo", badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200" },
  VIDEO_EMBED: { label: "Vídeo", badgeClass: "bg-slate-900 text-white" },
  TEXT: { label: "Texto", badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200" },
};

function stripExtension(name: string): string {
  return name.replace(/\.[^/.]+$/, "").trim() || name;
}

export function ContentManager({
  productId,
  contents,
}: {
  productId: string;
  contents: ProductContentItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AddTab>("FILE");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Upload de arquivos
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileTitle, setFileTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Vídeo
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  // Texto
  const [textTitle, setTextTitle] = useState("");
  const [textBody, setTextBody] = useState("");

  const [isPending, startTransition] = useTransition();

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    setError(null);
    setFeedback(null);
    setUploading(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadFiles(selected, {
        purpose: "content",
        productId,
        onProgress: setUploadProgress,
      });

      const payload = uploaded.map((file, index) => ({
        title:
          uploaded.length === 1 && fileTitle.trim()
            ? fileTitle.trim()
            : stripExtension(file.originalName || file.fileName) || `Arquivo ${index + 1}`,
        fileUrl: file.url,
        fileName: file.fileName,
        fileSize: file.fileSize,
      }));

      const result = await addFileContentsAction(productId, payload);
      if (!result.ok) {
        setError(result.error);
      } else {
        setFileTitle("");
        setFeedback(`${payload.length} arquivo(s) anexado(s) com sucesso.`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar arquivos.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAddVideo(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    startTransition(async () => {
      const result = await addVideoContentAction(productId, {
        title: videoTitle,
        url: videoUrl,
      });
      if (!result.ok) {
        setError(result.error);
      } else {
        setVideoTitle("");
        setVideoUrl("");
        setFeedback("Aula em vídeo adicionada.");
        router.refresh();
      }
    });
  }

  function handleAddText(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    startTransition(async () => {
      const result = await addTextContentAction(productId, {
        title: textTitle,
        text: textBody,
      });
      if (!result.ok) {
        setError(result.error);
      } else {
        setTextTitle("");
        setTextBody("");
        setFeedback("Conteúdo em texto adicionado.");
        router.refresh();
      }
    });
  }

  function handleMove(contentId: string, direction: "up" | "down") {
    setError(null);
    setFeedback(null);
    startTransition(async () => {
      const result = await moveContentAction(productId, contentId, direction);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  function handleDelete(content: ProductContentItem) {
    if (!window.confirm(`Remover "${content.title}" deste produto?`)) return;
    setError(null);
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteContentAction(productId, content.id);
      if (!result.ok) {
        setError(result.error);
      } else {
        setFeedback("Conteúdo removido.");
        router.refresh();
      }
    });
  }

  const tabs: Array<{ id: AddTab; label: string; icon: typeof FileIcon }> = [
    { id: "FILE", label: "Upload de arquivos", icon: FileIcon },
    { id: "VIDEO_EMBED", label: "Vídeo (embed)", icon: VideoIcon },
    { id: "TEXT", label: "Texto / Aula", icon: TextIcon },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-slate-100 px-6 py-5">
        <h2 className="text-lg font-semibold text-slate-900">Conteúdos do produto</h2>
        <p className="mt-1 text-sm text-slate-600">
          Anexe múltiplos arquivos (PDF, ZIP, planilhas, imagens), vídeos ou textos e organize a
          ordem de entrega para os compradores.
        </p>
      </div>

      <div className="space-y-6 p-6">
        {error ? <FormAlert tone="error">{error}</FormAlert> : null}
        {feedback ? <FormAlert tone="success">{feedback}</FormAlert> : null}

        {/* Seletor de tipo de conteúdo para adicionar */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-4 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Icon width={15} height={15} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "FILE" ? (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="content-file-title"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Título personalizado (opcional ao enviar 1 arquivo)
                </label>
                <input
                  id="content-file-title"
                  type="text"
                  value={fileTitle}
                  onChange={(event) => setFileTitle(event.target.value)}
                  placeholder="Ex.: E-book Completo (PDF)"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-8 text-center">
                <UploadIcon className="text-emerald-600" width={28} height={28} />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  {uploading
                    ? `Enviando arquivos... ${uploadProgress}%`
                    : "Selecione um ou mais arquivos para anexar"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  PDF, ZIP, EPUB, DOCX, XLSX, CSV, TXT, imagens, MP4 ou MP3 (até 10 arquivos por vez)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  disabled={uploading}
                  onChange={handleFileSelect}
                  className="hidden"
                  id="content-file-upload"
                />
                <label
                  htmlFor="content-file-upload"
                  className={`${buttonStyles.primary} mt-4 cursor-pointer`}
                >
                  <UploadIcon width={16} height={16} />
                  {uploading ? "Enviando..." : "Escolher arquivos"}
                </label>
              </div>
            </div>
          ) : null}

          {activeTab === "VIDEO_EMBED" ? (
            <form onSubmit={handleAddVideo} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="video-title"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Título da aula
                  </label>
                  <input
                    id="video-title"
                    type="text"
                    required
                    value={videoTitle}
                    onChange={(event) => setVideoTitle(event.target.value)}
                    placeholder="Ex.: Aula 01 — Introdução"
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="video-url"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Link do vídeo (YouTube, Vimeo ou embed)
                  </label>
                  <input
                    id="video-url"
                    type="url"
                    required
                    value={videoUrl}
                    onChange={(event) => setVideoUrl(event.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={isPending} className={buttonStyles.primary}>
                  {isPending ? "Adicionando..." : "Adicionar vídeo"}
                </button>
              </div>
            </form>
          ) : null}

          {activeTab === "TEXT" ? (
            <form onSubmit={handleAddText} className="space-y-3">
              <div>
                <label
                  htmlFor="text-title"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Título do módulo ou aviso
                </label>
                <input
                  id="text-title"
                  type="text"
                  required
                  value={textTitle}
                  onChange={(event) => setTextTitle(event.target.value)}
                  placeholder="Ex.: Boas-vindas e instruções de acesso"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label
                  htmlFor="text-body"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Conteúdo em texto
                </label>
                <textarea
                  id="text-body"
                  rows={4}
                  required
                  value={textBody}
                  onChange={(event) => setTextBody(event.target.value)}
                  placeholder="Escreva o conteúdo da aula, instruções ou links úteis..."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={isPending} className={buttonStyles.primary}>
                  {isPending ? "Adicionando..." : "Adicionar texto"}
                </button>
              </div>
            </form>
          ) : null}
        </div>

        {/* Lista de conteúdos ordenáveis */}
        {contents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">Nenhum conteúdo anexado ainda</p>
            <p className="mt-1 text-xs text-slate-500">
              Use as abas acima para enviar arquivos, vídeos ou textos para este produto.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {contents.map((item, index) => {
              const meta = TYPE_META[item.type];
              const Icon =
                item.type === "FILE"
                  ? FileIcon
                  : item.type === "VIDEO_EMBED"
                    ? VideoIcon
                    : TextIcon;

              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Icon width={15} height={15} className="shrink-0 text-slate-400" />
                        <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      {item.type === "FILE" ? (
                        <p className="truncate text-xs text-slate-500">
                          {item.fileName ?? "Arquivo"} · {formatBytes(item.fileSize)}
                          {item.fileUrl ? (
                            <>
                              {" · "}
                              <a
                                href={item.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium text-indigo-600 hover:underline"
                              >
                                Abrir arquivo
                              </a>
                            </>
                          ) : null}
                        </p>
                      ) : null}

                      {item.type === "VIDEO_EMBED" && item.fileUrl ? (
                        <p className="truncate font-mono text-xs text-slate-500">{item.fileUrl}</p>
                      ) : null}

                      {item.type === "TEXT" && item.textContent ? (
                        <p className="line-clamp-2 text-xs text-slate-600">{item.textContent}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={isPending || index === 0}
                      onClick={() => handleMove(item.id, "up")}
                      title="Mover para cima"
                      aria-label={`Mover ${item.title} para cima`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUpIcon width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      disabled={isPending || index === contents.length - 1}
                      onClick={() => handleMove(item.id, "down")}
                      title="Mover para baixo"
                      aria-label={`Mover ${item.title} para baixo`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDownIcon width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(item)}
                      title="Remover conteúdo"
                      aria-label={`Remover ${item.title}`}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <TrashIcon width={16} height={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
