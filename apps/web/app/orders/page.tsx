'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, type Order } from '../../lib/api';

const ORDER_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  SHIPPED: 'Enviado',
  CANCELLED: 'Cancelado',
};

function formatBRL(value: string): string {
  const num = Number(value);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isNaN(num) ? 0 : num);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    api.orders
      .list()
      .then((data) => {
        if (!cancelled) {
          setOrders(data);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Não foi possível carregar os pedidos da API.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    setUpdatingId(orderId);
    setError('');
    try {
      const updated = await api.orders.updateStatus(orderId, status);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? updated : order)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao atualizar status do pedido.',
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Pedidos
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Acompanhamento e atualização de status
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
            href="/checkout"
            className="rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-800"
          >
            Novo pedido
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
        <p className="text-sm text-zinc-600">Carregando pedidos...</p>
      ) : orders.length === 0 ? (
        <section className="rounded-lg border border-dashed border-zinc-300 p-10 text-center">
          <p className="text-zinc-600">Nenhum pedido registrado ainda.</p>
          <Link
            href="/checkout"
            className="mt-4 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Criar primeiro pedido
          </Link>
        </section>
      ) : (
        <section aria-label="Lista de pedidos" className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-zinc-500">
                    Pedido: {order.id}
                  </p>
                  <p className="mt-1 text-lg font-bold text-zinc-900">
                    {formatBRL(order.total)}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {new Date(order.createdAt).toLocaleString('pt-BR')} ·{' '}
                    {order.items?.length ?? 0} item(ns)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`status-${order.id}`}
                    className="text-xs font-medium text-zinc-600"
                  >
                    Status:
                  </label>
                  <select
                    id={`status-${order.id}`}
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        order.id,
                        e.target.value as OrderStatus,
                      )
                    }
                    className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none disabled:opacity-50"
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
