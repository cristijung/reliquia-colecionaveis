import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createCustomerSchema } from '@reliquia/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCustomerDto } from './dto/create-customer.dto.js';
import type { UpdateCustomerDto } from './dto/update-customer.dto.js';

type CustomerRow = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
};

type CreateCustomerPayload = Parameters<
  PrismaService['client']['orm']['public']['Customer']['create']
>[0];

type UpdateCustomerPayload = Parameters<
  ReturnType<
    PrismaService['client']['orm']['public']['Customer']['where']
  >['updateFirst']
>[0];

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private get customerTable() {
    return this.prisma.client.orm.public.Customer;
  }

  async create(rawBody: CreateCustomerDto): Promise<CustomerRow> {
    const parsed = createCustomerSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    try {
      const created = await this.customerTable.create(
        parsed.data as unknown as CreateCustomerPayload,
      );
      return created as unknown as CustomerRow;
    } catch {
      throw new ConflictException('Cliente já cadastrado com este e-mail.');
    }
  }

  async findAll(): Promise<CustomerRow[]> {
    const rows = await this.customerTable
      .orderBy((c) => c.createdAt.desc())
      .all();
    return rows as unknown as CustomerRow[];
  }

  async findOne(id: string): Promise<CustomerRow> {
    const customer = await this.customerTable.where({ id }).first();

    if (!customer) {
      throw new NotFoundException(`Cliente ${id} não encontrado.`);
    }

    return customer as unknown as CustomerRow;
  }

  async update(id: string, rawBody: UpdateCustomerDto): Promise<CustomerRow> {
    await this.findOne(id);

    const parsed = createCustomerSchema.partial().safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    try {
      const updated = await this.customerTable
        .where({ id })
        .updateFirst(parsed.data as unknown as UpdateCustomerPayload);

      if (!updated) {
        throw new NotFoundException(`Cliente ${id} não encontrado.`);
      }

      return updated as unknown as CustomerRow;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ConflictException('Conflito ao atualizar cliente.');
    }
  }

  async remove(id: string): Promise<CustomerRow> {
    await this.findOne(id);

    const deleted = await this.customerTable.where({ id }).deleteFirst();
    if (!deleted) {
      throw new NotFoundException(`Cliente ${id} não encontrado.`);
    }

    return deleted as unknown as CustomerRow;
  }
}
