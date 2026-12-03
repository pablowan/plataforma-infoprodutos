"use client";

import type { DeliveryType } from "@prisma/client";
import { useActionState, useRef, useState, useTransition } from "react";
import { BoxIcon, TrashIcon, UploadIcon } from "@/components/icons";
import { Card, buttonStyles } from "@/components/ui/dashboard";
import { Field, FormAlert } from "@/components/ui/field";
import { uploadFiles } from "@/lib/upload-client";
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
  type ProductFormState,
} from "./actions";

export type EditableProduct = {
  id: string;
  title: string;
  description: string;
  price: number;
  coverUrl: string | null;
  deliveryType: DeliveryType;
  externalUrl: string | null;
  active: boolean;
  ordersCount: number;
};

const DELIVERY_OPTIONS: Array<{ value: DeliveryType; label: string; description: string }> = [
  {
    value: "FILE_DOWNLOAD",
    label: "Download de arquivos",
    description: "Ideal para e-books, PDFs, planilhas, templates e pacotes ZIP.",
  },
  {
    value: "COURSE_AREA",
    label: "Área de membros",
    description: "Ideal para cursos com aulas em vídeo, textos e materiais complementares.",
  },
  {
    value: "EXTERNAL_LINK",
    label: "Link externo",
    description: "Redireciona ou libera um link externo após a confirmação do pagamento.",
  },
];

function formatCentsToBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parsePriceToCents(value: string): number {
  const digits = value.replace(/\D/g, "");
  if (!digits) return 0;
  return Math.min(Number(digits), 100_000_00);
}

const initialState: ProductFormState = {};

export function ProductForm({ product }: { product?: EditableProduct }) {
  const isEditing = Boolean(product);
  const action = isEditing ? updateProductAction : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  const [priceCents, setPriceCents] = useState<number>(() =>
    product ? Math.round(product.price * 100) : 4990
  );
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(
    product?.deliveryType ?? "FILE_DOWNLOAD"
  );
  const [coverUrl, setCoverUrl] = useState<string>(product?.coverUrl ?? "");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDeleteTransition] = useTransition();
  const coverInputRef = useRef<HTMLInputElement>(null);

  async function handleCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setCoverError(null);
    setUploadingCover(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadFiles([file], {
        purpose: "cover",
        onProgress: setUploadProgress,
      });
      if (uploaded[0]) {
        setCoverUrl(uploaded[0].url);
      }
    } catch (error) {
      setCoverError(error instanceof Error ? error.message : "Erro ao enviar a capa.");
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  }

  function handleDelete() {
    if (!product) return;
    if (!window.confirm("Tem certeza que deseja excluir este produto e todos os seus conteúdos?")) {
      return;
    }
    setDeleteError(null);
    startDeleteTransition(async () => {
      const result = await deleteProductAction(product.id);
      if (result && !result.ok) {
        setDeleteError(result.error);
      }
    });
  }

  return (
    <Card className="p-6">
      <form action={formAction} className="space-y-6" noValidate>
        {product ? <input type="hidden" name="productId" value={product.id} /> : null}
        <input type="hidden" name="coverUrl" value={coverUrl} />
        <input type="hidden" name="price" value={(priceCents / 100).toFixed(2)} />

        {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
        {state.success ? <FormAlert tone="success">{state.success}</FormAlert> : null}
        {deleteError ? <FormAlert tone="error">{deleteError}</FormAlert> : null}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Imagem de capa */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Imagem de capa</label>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <div className="relative aspect-video w-full bg-slate-100">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverUrl} alt="Capa do produto" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-slate-400">
                    <BoxIcon width={32} height={32} />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white p-3">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleCoverChange}
                  className="hidden"
                  id="cover-upload"
                />
                <label
                  htmlFor="cover-upload"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <UploadIcon width={14} height={14} />
                  {uploadingCover
                    ? `Enviando ${uploadProgress}%`
                    : coverUrl
                      ? "Trocar capa"
                      : "Enviar capa"}
                </label>
                {coverUrl ? (
                  <button
                    type="button"
                    onClick={() => setCoverUrl("")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Remover
                  </button>
                ) : null}
              </div>
            </div>
            {coverError || state.fieldErrors?.coverUrl ? (
              <p className="text-xs text-red-600">{coverError ?? state.fieldErrors?.coverUrl}</p>
            ) : (
              <p className="text-xs text-slate-500">PNG, JPG ou WEBP (proporção 16:9 recomendada).</p>
            )}
          </div>

          {/* Dados principais */}
          <div className="space-y-5 lg:col-span-2">
            <Field
              label="Título do produto"
              name="title"
              placeholder="Ex.: Guia Prático de Produtividade Digital"
              defaultValue={product?.title ?? ""}
              error={state.fieldErrors?.title}
              required
            />

            <div className="space-y-1.5">
              <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                Descrição
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                defaultValue={product?.description ?? ""}
                placeholder="Explique o que o comprador vai receber e quais resultados o produto entrega."
                className={`block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                  state.fieldErrors?.description
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/15"
                }`}
                required
              />
              {state.fieldErrors?.description ? (
                <p className="text-xs text-red-600">{state.fieldErrors.description}</p>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="price-display" className="block text-sm font-medium text-slate-700">
                  Preço (R$)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-slate-500">
                    R$
                  </span>
                  <input
                    id="price-display"
                    type="text"
                    inputMode="numeric"
                    value={formatCentsToBRL(priceCents)}
                    onChange={(event) => setPriceCents(parsePriceToCents(event.target.value))}
                    className={`block w-full rounded-xl border bg-white py-2.5 pl-10 pr-3.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs outline-none transition focus:ring-4 ${
                      state.fieldErrors?.price
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                        : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/15"
                    }`}
                  />
                </div>
                {state.fieldErrors?.price ? (
                  <p className="text-xs text-red-600">{state.fieldErrors.price}</p>
                ) : (
                  <p className="text-xs text-slate-500">Valor mínimo: R$ 1,00.</p>
                )}
              </div>

              {isEditing ? (
                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={product?.active ?? true}
                      className="size-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 focus:ring-emerald-500"
                    />
                    Produto ativo (disponível no checkout)
                  </label>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Tipo de entrega */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-slate-700">Tipo de entrega</legend>
          <div className="grid gap-3 md:grid-cols-3">
            {DELIVERY_OPTIONS.map((option) => {
              const selected = deliveryType === option.value;
              return (
                <label
                  key={option.value}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/15"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="deliveryType"
                      value={option.value}
                      checked={selected}
                      onChange={() => setDeliveryType(option.value)}
                      className="accent-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-sm font-semibold text-slate-900">{option.label}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{option.description}</p>
                </label>
              );
            })}
          </div>
          {state.fieldErrors?.deliveryType ? (
            <p className="text-xs text-red-600">{state.fieldErrors.deliveryType}</p>
          ) : null}
        </fieldset>

        {deliveryType === "EXTERNAL_LINK" ? (
          <Field
            label="URL de entrega externa"
            name="externalUrl"
            type="url"
            placeholder="https://comunidade.seudominio.com/acesso"
            defaultValue={product?.externalUrl ?? ""}
            error={state.fieldErrors?.externalUrl}
            hint="O comprador será direcionado para este link após a aprovação do pagamento."
            required
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          {isEditing && product ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting || product.ordersCount > 0}
              title={
                product.ordersCount > 0
                  ? "Produtos com vendas não podem ser excluídos; desative o produto."
                  : "Excluir produto"
              }
              className={buttonStyles.danger}
            >
              <TrashIcon width={16} height={16} />
              {deleting ? "Excluindo..." : "Excluir produto"}
            </button>
          ) : (
            <p className="text-xs text-slate-500">
              Após criar o produto, você poderá anexar arquivos, vídeos e textos na próxima tela.
            </p>
          )}

          <button
            type="submit"
            disabled={pending || uploadingCover}
            className={buttonStyles.primary}
          >
            {pending
              ? "Salvando..."
              : isEditing
                ? "Salvar alterações"
                : "Criar produto e adicionar conteúdos"}
          </button>
        </div>
      </form>
    </Card>
  );
}
