import type { CreateProductInput } from '@reliquia/contracts';

export class CreateProductDto implements CreateProductInput {
  name!: string;
  slug!: string;
  description?: string;
  price!: number;
  stock!: number;
  isLimited!: boolean;
  imageUrl?: string;
  categoryId!: string;
}
