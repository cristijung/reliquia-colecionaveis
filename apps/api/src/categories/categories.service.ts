import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createCategorySchema } from '@reliquia/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
};

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private get categoryTable() {
    return this.prisma.client.orm.public.Category;
  }

  async create(rawBody: CreateCategoryDto): Promise<CategoryRow> {
    const parsed = createCategorySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    try {
      const created = await this.categoryTable.create(parsed.data);
      return created as CategoryRow;
    } catch {
      throw new ConflictException('Categoria já existe com este nome ou slug.');
    }
  }

  async findAll(): Promise<CategoryRow[]> {
    const rows = await this.categoryTable
      .orderBy((c) => c.name.asc())
      .all();
    return rows as CategoryRow[];
  }

  async findOne(id: string): Promise<CategoryRow> {
    const category = await this.categoryTable.where({ id }).first();

    if (!category) {
      throw new NotFoundException(`Categoria ${id} não encontrada.`);
    }

    return category as CategoryRow;
  }

  async update(id: string, rawBody: UpdateCategoryDto): Promise<CategoryRow> {
    await this.findOne(id);

    const parsed = createCategorySchema.partial().safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    try {
      const updated = await this.categoryTable
        .where({ id })
        .updateFirst(parsed.data);

      if (!updated) {
        throw new NotFoundException(`Categoria ${id} não encontrada.`);
      }

      return updated as CategoryRow;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ConflictException('Conflito ao atualizar categoria.');
    }
  }

  async remove(id: string): Promise<CategoryRow> {
    await this.findOne(id);

    const deleted = await this.categoryTable.where({ id }).deleteFirst();
    if (!deleted) {
      throw new NotFoundException(`Categoria ${id} não encontrada.`);
    }

    return deleted as CategoryRow;
  }
}
