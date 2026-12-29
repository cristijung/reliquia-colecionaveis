import type { CreateCategoryInput } from '@reliquia/contracts';

export class CreateCategoryDto implements CreateCategoryInput {
  name!: string;
  slug!: string;
}
