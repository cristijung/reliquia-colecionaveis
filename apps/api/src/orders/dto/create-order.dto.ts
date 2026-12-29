import type { CreateOrderInput } from '@reliquia/contracts';

export class CreateOrderDto implements CreateOrderInput {
  customerId!: string;
  items!: Array<{
    productId: string;
    quantity: number;
  }>;
}
