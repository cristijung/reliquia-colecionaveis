import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { z } from 'zod';
import { createOrderSchema } from '@reliquia/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import type { UpdateOrderDto } from './dto/update-order.dto.js';

type OrderItemRow = {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: string;
};

type OrderRow = {
  id: string;
  customerId: string;
  status: string;
  total: string;
  createdAt: Date;
};

type OrderWithItems = OrderRow & {
  items: OrderItemRow[];
};

type OrderRecord = {
  id: string;
  customerId: string;
  status: string;
  total: { toString(): string } | string | number;
  createdAt: Date;
};

type OrderItemRecord = {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: { toString(): string } | string | number;
};

type ProductStockRecord = {
  id: string;
  name: string;
  stock: number;
  price: { toString(): string } | string | number;
};

type CreateOrderPayload = Parameters<
  PrismaService['client']['orm']['public']['Order']['create']
>[0];

type CreateOrderItemPayload = Parameters<
  PrismaService['client']['orm']['public']['OrderItem']['create']
>[0];

type UpdateOrderPayload = Parameters<
  ReturnType<
    PrismaService['client']['orm']['public']['Order']['where']
  >['updateFirst']
>[0];

type UpdateProductPayload = Parameters<
  ReturnType<
    PrismaService['client']['orm']['public']['Product']['where']
  >['updateFirst']
>[0];

const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']),
});

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private get orderTable() {
    return this.prisma.client.orm.public.Order;
  }

  private get orderItemTable() {
    return this.prisma.client.orm.public.OrderItem;
  }

  private get customerTable() {
    return this.prisma.client.orm.public.Customer;
  }

  private get productTable() {
    return this.prisma.client.orm.public.Product;
  }

  private toMoneyString(value: { toString(): string } | string | number): string {
    return typeof value === 'string' ? value : value.toString();
  }

  private toCents(value: { toString(): string } | string | number): number {
    const num = Number(this.toMoneyString(value));
    return Math.round(num * 100);
  }

  private serializeOrder(row: OrderRecord): OrderRow {
    return {
      ...row,
      total: this.toMoneyString(row.total),
    };
  }

  private serializeOrderItem(row: OrderItemRecord): OrderItemRow {
    return {
      ...row,
      unitPrice: this.toMoneyString(row.unitPrice),
    };
  }

  async create(rawBody: CreateOrderDto): Promise<OrderWithItems> {
    const parsed = createOrderSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const customer = await this.customerTable
      .where({ id: parsed.data.customerId })
      .first();

    if (!customer) {
      throw new BadRequestException(
        `Cliente ${parsed.data.customerId} não encontrado.`,
      );
    }

    if (parsed.data.items.length === 0) {
      throw new BadRequestException('A encomenda precisa de pelo menos 1 item.');
    }

    const resolvedItems: Array<{
      product: ProductStockRecord;
      quantity: number;
      unitPriceString: string;
      unitPriceCents: number;
    }> = [];

    for (const item of parsed.data.items) {
      const product = await this.productTable
        .where({ id: item.productId })
        .first();

      if (!product) {
        throw new BadRequestException(
          `Produto ${item.productId} não encontrado.`,
        );
      }

      const typedProduct = product as unknown as ProductStockRecord;
      if (typedProduct.stock < item.quantity) {
        throw new BadRequestException(
          `Estoque insuficiente para "${typedProduct.name}" (disponível: ${typedProduct.stock}).`,
        );
      }

      const unitPriceCents = this.toCents(typedProduct.price);
      resolvedItems.push({
        product: typedProduct,
        quantity: item.quantity,
        unitPriceString: (unitPriceCents / 100).toFixed(2),
        unitPriceCents,
      });
    }

    const totalCents = resolvedItems.reduce(
      (acc, entry) => acc + entry.unitPriceCents * entry.quantity,
      0,
    );
    const totalString = (totalCents / 100).toFixed(2);

    const createdOrder = await this.orderTable.create({
      customerId: parsed.data.customerId,
      status: 'PENDING',
      total: totalString,
    } as unknown as CreateOrderPayload);

    const orderRow = this.serializeOrder(
      createdOrder as unknown as OrderRecord,
    );

    const createdItems: OrderItemRow[] = [];

    for (const entry of resolvedItems) {
      const createdItem = await this.orderItemTable.create({
        orderId: orderRow.id,
        productId: entry.product.id,
        quantity: entry.quantity,
        unitPrice: entry.unitPriceString,
      } as unknown as CreateOrderItemPayload);

      createdItems.push(
        this.serializeOrderItem(createdItem as unknown as OrderItemRecord),
      );

      await this.productTable.where({ id: entry.product.id }).updateFirst({
        stock: entry.product.stock - entry.quantity,
      } as unknown as UpdateProductPayload);
    }

    return {
      ...orderRow,
      items: createdItems,
    };
  }

  async findAll(): Promise<OrderWithItems[]> {
    const orders = await this.orderTable
      .orderBy((o) => o.createdAt.desc())
      .all();
    const allItems = await this.orderItemTable.all();

    const itemsByOrder = new Map<string, OrderItemRow[]>();
    for (const rawItem of allItems as unknown as OrderItemRecord[]) {
      const serialized = this.serializeOrderItem(rawItem);
      const list = itemsByOrder.get(serialized.orderId) ?? [];
      list.push(serialized);
      itemsByOrder.set(serialized.orderId, list);
    }

    return (orders as unknown as OrderRecord[]).map((order) => {
      const row = this.serializeOrder(order);
      return {
        ...row,
        items: itemsByOrder.get(row.id) ?? [],
      };
    });
  }

  async findOne(id: string): Promise<OrderWithItems> {
    const order = await this.orderTable.where({ id }).first();
    if (!order) {
      throw new NotFoundException(`Encomenda ${id} não encontrada.`);
    }

    const row = this.serializeOrder(order as unknown as OrderRecord);
    const items = await this.orderItemTable.where({ orderId: id }).all();

    return {
      ...row,
      items: (items as unknown as OrderItemRecord[]).map((item) =>
        this.serializeOrderItem(item),
      ),
    };
  }

  async updateStatus(
    id: string,
    rawBody: UpdateOrderDto,
  ): Promise<OrderWithItems> {
    await this.findOne(id);

    const parsed = updateOrderStatusSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const updated = await this.orderTable.where({ id }).updateFirst({
      status: parsed.data.status,
    } as unknown as UpdateOrderPayload);

    if (!updated) {
      throw new NotFoundException(`Encomenda ${id} não encontrada.`);
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<OrderRow> {
    await this.findOne(id);

    const existingItems = await this.orderItemTable.where({ orderId: id }).all();
    for (const rawItem of existingItems as unknown as OrderItemRecord[]) {
      await this.orderItemTable.where({ id: rawItem.id }).deleteFirst();
    }

    const deleted = await this.orderTable.where({ id }).deleteFirst();
    if (!deleted) {
      throw new NotFoundException(`Encomenda ${id} não encontrada.`);
    }

    return this.serializeOrder(deleted as unknown as OrderRecord);
  }
}
