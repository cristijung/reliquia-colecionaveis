import { z } from 'zod';

// --- CATEGORIES ---
export const createCategorySchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Use apenas letras minúsculas, números e hífen'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

// --- PRODUCTS ---
export const createProductSchema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  price: z.number().positive('Preço deve ser maior que zero'),
  stock: z.number().int().min(0, 'Estoque não pode ser negativo').default(0),
  isLimited: z.boolean().default(false),
  imageUrl: z.string().url('URL de imagem inválida').optional(),
  categoryId: z.string().uuid('categoryId inválido'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

// --- CUSTOMERS ---
export const createCustomerSchema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  email: z.string().email('E-mail inválido'),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

// --- ORDERS ---
export const orderItemInputSchema = z.object({
  productId: z.string().uuid('productId inválido'),
  quantity: z.number().int().positive('Quantidade deve ser pelo menos 1'),
});

export const createOrderSchema = z.object({
  customerId: z.string().uuid('customerId inválido'),
  items: z.array(orderItemInputSchema).min(1, 'O pedido precisa de pelo menos 1 item'),
});

export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
