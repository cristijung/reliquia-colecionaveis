'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, type Category } from '../../lib/api';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildSlug(base: string, forceUnique: boolean): string {
  const clean = toSlug(base) || 'item';
  if (!forceUnique) return clean;
  const suffix = Date.now().toString(36).slice(-4);
  return `${clean}-${suffix}`;
}

export default function AdminPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const [prodName, setProdName] = useState('');
  const [prodSlug, setProdSlug] = useState('');
  const [prodSlugEdited, setProdSlugEdited] = useState(false);
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('1');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodIsLimited, setProdIsLimited] = useState(false);
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [savingProd, setSavingProd] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api.categories
      .list()
      .then((data) => {
        if (!cancelled) {
          setCategories(data);
          if (data.length > 0) {
            setProdCategoryId(data[0].id);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Não foi possível carregar as categorias da API.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingCat(true);

    try {
      const created = await api.categories.create({
        name: catName.trim(),
        slug: (catSlug || toSlug(catName)).trim(),
      });
      setCategories((prev) => [...prev, created]);
      setProdCategoryId(created.id);
      setCatName('');
      setCatSlug('');
      setFeedback(`Categoria "${created.name}" cadastrada.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao cadastrar categoria.',
      );
    } finally {
      setSavingCat(false);
    }
  }

  async function handleCreateProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!prodCategoryId) {
      setError('Cadastre e selecione uma categoria primeiro.');
      return;
    }

    setSavingProd(true);
    try {
      const created = await api.products.create({
        name: prodName.trim(),
        slug: prodSlugEdited ? toSlug(prodSlug) : buildSlug(prodName, true),
        description: prodDesc.trim() || undefined,
        price: Number(prodPrice),
        stock: Number(prodStock),
        imageUrl: prodImageUrl.trim() || undefined,
        isLimited: prodIsLimited,
        categoryId: prodCategoryId,
      });
      setProdName('');
      setProdSlug('');
      setProdSlugEdited(false);
      setProdDesc('');
      setProdPrice('');
      setProdStock('1');
      setProdImageUrl('');
      setProdIsLimited(false);
      setFeedback(`Produto "${created.name}" cadastrado no catálogo.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao cadastrar produto.',
      );
    } finally {
      setSavingProd(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl bg-zinc-50 px-6 py-10 text-zinc-900">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Administração
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Cadastro de categorias e produtos no Relíquia Colecionáveis
          </p>
        </div>

        <nav className="flex flex-wrap gap-3 text-sm font-medium">
          <Link
            href="/"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Catálogo
          </Link>
          <Link
            href="/checkout"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Checkout
          </Link>
          <Link
            href="/orders"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Pedidos
          </Link>
        </nav>
      </header>

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="mb-6 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          {feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <form
          onSubmit={handleCreateCategory}
          className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-zinc-900">
            Nova Categoria
          </h2>

          <div>
            <label
              htmlFor="catName"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Nome
            </label>
            <input
              id="catName"
              type="text"
              required
              value={catName}
              onChange={(e) => {
                setCatName(e.target.value);
                setCatSlug(toSlug(e.target.value));
              }}
              placeholder="Ex: Action Figures"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="catSlug"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Slug
            </label>
            <input
              id="catSlug"
              type="text"
              required
              value={catSlug}
              onChange={(e) => setCatSlug(toSlug(e.target.value))}
              placeholder="action-figures"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingCat}
            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {savingCat ? 'Salvando...' : 'Cadastrar categoria'}
          </button>
        </form>

        <form
          onSubmit={handleCreateProduct}
          className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-zinc-900">Novo Produto</h2>

          <div>
            <label
              htmlFor="prodCategory"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Categoria
            </label>
            <select
              id="prodCategory"
              required
              value={prodCategoryId}
              onChange={(e) => setProdCategoryId(e.target.value)}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            >
              {categories.length === 0 ? (
                <option value="">Cadastre uma categoria primeiro</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="prodName"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Nome
            </label>
            <input
              id="prodName"
              type="text"
              required
              value={prodName}
              onChange={(e) => {
                const value = e.target.value;
                setProdName(value);
                if (!prodSlugEdited) {
                  setProdSlug(toSlug(value));
                }
              }}
              placeholder="Ex: Darth Vader 1/6"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prodSlug"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Slug
            </label>
            <input
              id="prodSlug"
              type="text"
              required
              value={prodSlug}
              onChange={(e) => {
                setProdSlugEdited(true);
                setProdSlug(toSlug(e.target.value));
              }}
              placeholder="darth-vader-1-6"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <p className="mt-1 text-xs text-zinc-500">
              Se não editar manualmente, um sufixo curto único será adicionado ao salvar.
            </p>
          </div>

          <div>
            <label
              htmlFor="prodDesc"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Descrição
            </label>
            <textarea
              id="prodDesc"
              rows={2}
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Edição comemorativa..."
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prodPrice"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                Preço (R$)
              </label>
              <input
                id="prodPrice"
                type="number"
                step="0.01"
                min="0"
                required
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="499.90"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prodStock"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                Estoque
              </label>
              <input
                id="prodStock"
                type="number"
                min="0"
                required
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prodImageUrl"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              URL da imagem (opcional)
            </label>
            <input
              id="prodImageUrl"
              type="url"
              value={prodImageUrl}
              onChange={(e) => setProdImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={prodIsLimited}
              onChange={(e) => setProdIsLimited(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300"
            />
            Edição limitada
          </label>

          <button
            type="submit"
            disabled={savingProd}
            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {savingProd ? 'Salvando...' : 'Cadastrar produto'}
          </button>
        </form>
      </div>
    </main>
  );
}
