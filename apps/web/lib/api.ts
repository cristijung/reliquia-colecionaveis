const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type CreateCategoryPayload = {
  name: string;
  slug: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  stock: number;
  imageUrl: string | null;
  isLimited: boolean;
  categoryId: string;
  createdAt: string;
};

export type CreateProductPayload = {
  name: string;
  slug: string;
  description?: string;
  price: number;
  stock: number;
  imageUrl?: string;
  isLimited: boolean;
  categoryId: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

export type CreateCustomerPayload = {
  name: string;
  email: string;
};

export type OrderItem = {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: string;
};

export type Order = {
  id: string;
  customerId: string;
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED' | string;
  total: string;
  createdAt: string;
  items: OrderItem[];
};

export type CreateOrderPayload = {
  customerId: string;
  items: Array<{ productId: string; quantity: number }>;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(errorBody || `Erro HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  categories: {
    list: () => request<Category[]>('/categories'),
    create: (payload: CreateCategoryPayload) =>
      request<Category>('/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  products: {
    list: () => request<Product[]>('/products'),
    get: (id: string) => request<Product>(`/products/${id}`),
    create: (payload: CreateProductPayload) =>
      request<Product>('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  customers: {
    list: () => request<Customer[]>('/customers'),
    create: (payload: CreateCustomerPayload) =>
      request<Customer>('/customers', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  orders: {
    list: () => request<Order[]>('/orders'),
    create: (payload: CreateOrderPayload) =>
      request<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateStatus: (
      id: string,
      status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED',
    ) =>
      request<Order>(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },
};


// api.ts é a camada de comunicação HTTP (cliente de API) do frontend com o backend em NestJS (http://localhost:3001). 
// Em vez de espalhar fetch(...), URLs e cabeçalhos JSON por dentro de cada página ou componente, 
// ele centraliza tudo num único sítio.

// pq é bom ter este arquivo?
// manutenção: se mudar um path ou header no backend, altera num só lugar.
// segurança de tipos: o editor e o tsc avisam logo se um componente passar um campo errado ou esquecer o status do pedido.
// enfim ... separa bem responsabilidade de UI (renderização) da responsabilidade de rede (transporte).