import { Suspense } from 'react';
import Link from 'next/link';
import { api, type Category, type Product } from '../lib/api';

function formatBRL(value: string): string {
  const num = Number(value);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isNaN(num) ? 0 : num);
}

async function CatalogContent() {
  let categories: Category[] = [];
  let products: Product[] = [];
  let apiError = '';

  try {
    [categories, products] = await Promise.all([
      api.categories.list(),
      api.products.list(),
    ]);
  } catch {
    apiError =
      'Não foi possível ligar à API (http://localhost:3001). Assim que o apps/api estiver ativo, o catálogo aparece aqui.';
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  if (apiError) {
    return (
      <div
        role="alert"
        className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
      >
        {apiError}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <section className="rounded-lg border border-dashed border-zinc-300 p-10 text-center">
        <p className="text-zinc-600">
          Ainda não há produtos registados. Acesse a aba Admin para criar
          categorias e produtos.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Lista de colecionáveis"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {products.map((product) => (
        <article
          key={product.id}
          className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
        >
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                {categoryMap.get(product.categoryId) ?? 'Colecionável'}
              </span>
              {product.isLimited ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Edição Limitada
                </span>
              ) : null}
            </div>

            <h2 className="text-lg font-semibold text-zinc-900">
              {product.name}
            </h2>
            {product.description ? (
              <p className="mt-2 line-clamp-2 text-sm text-zinc-600">
                {product.description}
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
            <span className="text-xl font-bold text-zinc-900">
              {formatBRL(product.price)}
            </span>
            <span className="text-xs text-zinc-500">
              Stock: {product.stock}
            </span>
          </div>
        </article>
      ))}
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Relíquia Colecionáveis
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Catálogo ligado ao NestJS + Prisma ORM 8 + Supabase
          </p>
        </div>

        <nav className="flex flex-wrap gap-3 text-sm font-medium">
          <Link
            href="/"
            className="rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-800"
          >
            Catálogo
          </Link>
          <Link
            href="/checkout"
            className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Checkout
          </Link>
          <Link
            href="/orders"
            className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Pedidos
          </Link>
          <Link
            href="/admin"
            className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Admin
          </Link>
        </nav>
      </header>

      <Suspense
        fallback={
          <p className="text-sm text-zinc-600">Carregando catálogo...</p>
        }
      >
        <CatalogContent />
      </Suspense>
    </main>
  );
}
