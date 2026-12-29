'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, type Product } from '../../lib/api';

function formatBRL(value: string | number): string {
  const num = Number(value);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isNaN(num) ? 0 : num);
}

export default function CheckoutPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    api.products
      .list()
      .then((data) => {
        setProducts(data);
        if (data.length > 0) {
          setSelectedProductId(data[0].id);
        }
      })
      .catch(() => {
        setError('Erro ao carregar produtos da API.');
      })
      .finally(() => setLoading(false));
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const estimatedTotal = selectedProduct
    ? Number(selectedProduct.price) * quantity
    : 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!selectedProductId) {
      setError('Selecione um produto.');
      return;
    }

    setSubmitting(true);
    try {
      const customer = await api.customers.create({
        name: customerName.trim(),
        email: customerEmail.trim(),
      });

      await api.orders.create({
        customerId: customer.id,
        items: [{ productId: selectedProductId, quantity }],
      });

      router.push('/orders');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível finalizar o pedido.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Finalizar Pedido
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Cadastro de cliente e envio da encomenda para a API
          </p>
        </div>

        <nav className="flex gap-3 text-sm font-medium">
          <Link
            href="/"
            className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-zinc-100"
          >
            Catálogo
          </Link>
          <Link
            href="/orders"
            className="rounded-md border border-zinc-300 px-4 py-2 text-zinc-700 hover:bg-zinc-100"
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

      {loading ? (
        <p className="text-sm text-zinc-600">Carregando produtos...</p>
      ) : products.length === 0 ? (
        <section className="rounded-lg border border-dashed border-zinc-300 p-8 text-center">
          <p className="text-sm text-zinc-600">
            Nenhum produto disponível para pedido ainda.
          </p>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
        >
          <fieldset className="space-y-4">
            <legend className="text-base font-semibold text-zinc-900">
              Dados do cliente
            </legend>

            <div>
              <label
                htmlFor="customerName"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                Nome
              </label>
              <input
                id="customerName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex: Ana Souza"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customerEmail"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                E-mail
              </label>
              <input
                id="customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="ana@email.com"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4 border-t border-zinc-100 pt-6">
            <legend className="text-base font-semibold text-zinc-900">
              Item do pedido
            </legend>

            <div>
              <label
                htmlFor="product"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                Produto
              </label>
              <select
                id="product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {formatBRL(product.price)} (estoque:{' '}
                    {product.stock})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quantity"
                className="mb-1 block text-sm font-medium text-zinc-700"
              >
                Quantidade
              </label>
              <input
                id="quantity"
                type="number"
                min={1}
                max={selectedProduct?.stock || 1}
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-32 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </fieldset>

          <div className="flex items-center justify-between border-t border-zinc-100 pt-6">
            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Estimativa (validada no servidor)
              </p>
              <p className="text-2xl font-bold text-zinc-900">
                {formatBRL(estimatedTotal)}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? 'Enviando...' : 'Confirmar pedido'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
