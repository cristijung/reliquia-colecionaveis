import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { createProductSchema } from '@reliquia/contracts';
import BigNumber from 'bignumber.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';

type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: { toString(): string } | string | number;
  stock: number;
  isLimited: boolean;
  imageUrl: string | null;
  categoryId: string;
  createdAt: Date;
};

type ProductRow = Omit<ProductRecord, 'price'> & {
  price: string;
};

type CreateInputPayload = Parameters<
  PrismaService['client']['orm']['public']['Product']['create']
>[0];

type UpdateInputPayload = Parameters<
  ReturnType<
    PrismaService['client']['orm']['public']['Product']['where']
  >['updateFirst']
>[0];

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const causeMsg =
      error.cause instanceof Error ? ` (${error.cause.message})` : '';
    return `${error.message}${causeMsg}`;
  }
  return String(error);
}

function isUniqueSlugConflict(error: unknown): boolean {
  const message = extractErrorMessage(error).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  return (
    code === '23505' ||
    code === 'P2002' ||
    message.includes('unique constraint') ||
    message.includes('duplicate key') ||
    message.includes('product_slug_key')
  );
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private get productTable() {
    return this.prisma.client.orm.public.Product;
  }

  private get categoryTable() {
    return this.prisma.client.orm.public.Category;
  }

  private serializeProduct(row: ProductRecord): ProductRow {
    return {
      ...row,
      price: typeof row.price === 'string' ? row.price : row.price.toString(),
    };
  }

  private async ensureCategoryExists(categoryId: string): Promise<void> {
    const category = await this.categoryTable
      .where({ id: categoryId })
      .first();

    if (!category) {
      throw new BadRequestException(`Categoria ${categoryId} não encontrada.`);
    }
  }

  async create(rawBody: CreateProductDto): Promise<ProductRow> {
    const parsed = createProductSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    await this.ensureCategoryExists(parsed.data.categoryId);

    const existing = await this.productTable
      .where({ slug: parsed.data.slug })
      .first();
    if (existing) {
      throw new ConflictException('Produto já existe com este slug.');
    }

    const payload = {
      id: crypto.randomUUID(),
      ...parsed.data,
      price: new BigNumber(parsed.data.price),
    } as unknown as CreateInputPayload;

    try {
      const created = await this.productTable.create(payload);
      return this.serializeProduct(created as unknown as ProductRecord);
    } catch (error) {
      if (isUniqueSlugConflict(error)) {
        throw new ConflictException('Produto já existe com este slug.');
      }

      console.error('Erro ao criar produto:', error);
      throw new InternalServerErrorException(
        `Falha ao criar produto: ${extractErrorMessage(error)}`,
      );
    }
  }

  async findAll(options?: {
    categoryId?: string;
    isLimited?: boolean;
  }): Promise<ProductRow[]> {
    const rows = await this.productTable
      .orderBy((p) => p.createdAt.desc())
      .all();

    const serialized = (rows as unknown as ProductRecord[]).map((row) =>
      this.serializeProduct(row),
    );

    return serialized.filter((product) => {
      if (options?.categoryId && product.categoryId !== options.categoryId) {
        return false;
      }
      if (
        typeof options?.isLimited === 'boolean' &&
        product.isLimited !== options.isLimited
      ) {
        return false;
      }
      return true;
    });
  }

  async findOne(id: string): Promise<ProductRow> {
    const product = await this.productTable.where({ id }).first();

    if (!product) {
      throw new NotFoundException(`Produto ${id} não encontrado.`);
    }

    return this.serializeProduct(product as unknown as ProductRecord);
  }

  async update(id: string, rawBody: UpdateProductDto): Promise<ProductRow> {
    await this.findOne(id);

    const parsed = createProductSchema.partial().safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    if (parsed.data.categoryId) {
      await this.ensureCategoryExists(parsed.data.categoryId);
    }

    const payload = {
      ...parsed.data,
      ...(parsed.data.price !== undefined
        ? { price: new BigNumber(parsed.data.price) }
        : {}),
    } as unknown as UpdateInputPayload;

    try {
      const updated = await this.productTable
        .where({ id })
        .updateFirst(payload);

      if (!updated) {
        throw new NotFoundException(`Produto ${id} não encontrado.`);
      }

      return this.serializeProduct(updated as unknown as ProductRecord);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      if (isUniqueSlugConflict(error)) {
        throw new ConflictException('Conflito ao atualizar produto.');
      }
      console.error('Erro ao atualizar produto:', error);
      throw new InternalServerErrorException(
        `Falha ao atualizar produto: ${extractErrorMessage(error)}`,
      );
    }
  }

  async remove(id: string): Promise<ProductRow> {
    await this.findOne(id);

    const deleted = await this.productTable.where({ id }).deleteFirst();
    if (!deleted) {
      throw new NotFoundException(`Produto ${id} não encontrado.`);
    }

    return this.serializeProduct(deleted as unknown as ProductRecord);
  }
}
