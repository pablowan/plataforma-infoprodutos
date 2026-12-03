export type UploadedFile = {
  key: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  originalName: string;
};

/**
 * Envia arquivos para `POST /api/upload` reportando progresso (0-100).
 */
export function uploadFiles(
  files: File[],
  options: { purpose: "cover" | "content"; productId?: string; onProgress?: (percent: number) => void }
): Promise<UploadedFile[]> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("purpose", options.purpose);
    if (options.productId) formData.append("productId", options.productId);
    files.forEach((file) => formData.append("file", file));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        options.onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      const body = xhr.response as { files?: UploadedFile[]; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.files) {
        resolve(body.files);
      } else {
        reject(new Error(body?.error ?? "Falha no upload. Tente novamente."));
      }
    };
    xhr.onerror = () => reject(new Error("Erro de rede durante o upload."));

    xhr.send(formData);
  });
}
