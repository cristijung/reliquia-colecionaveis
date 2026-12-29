import type { CreateCustomerInput } from '@reliquia/contracts';

export class CreateCustomerDto implements CreateCustomerInput {
  name!: string;
  email!: string;
}
