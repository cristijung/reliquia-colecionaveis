import { Injectable } from '@nestjs/common';
import { db } from './db.js';

type ReliquiaDb = typeof db;

@Injectable()
export class PrismaService {
  readonly client: ReliquiaDb = db;
}
