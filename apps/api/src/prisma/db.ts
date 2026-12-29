import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

type ReliquiaDb = ReturnType<typeof postgres<Contract>>;

export const db: ReliquiaDb = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
});
