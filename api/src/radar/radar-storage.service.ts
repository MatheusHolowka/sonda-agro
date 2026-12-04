import {
  Inject,
  Injectable,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';
import type { RadarStoreData } from './radar.types.js';

export const RADAR_STORE_PATH = 'RADAR_STORE_PATH';

export type StorageMode = 'postgres' | 'json';

const STATE_ROW_ID = 'default';

export function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .replace(/^(['"])([\s\S]*)\1$/, '$2')
    .trim();
}

export function sanitizePostgresUrl(rawUrl: string): {
  connectionString: string;
  isLocalDb: boolean;
} {
  const cleaned = cleanEnvValue(rawUrl);
  const isLocalDb =
    cleaned.includes('localhost') || cleaned.includes('127.0.0.1');

  try {
    const parsed = new URL(cleaned);
    parsed.searchParams.delete('channel_binding');
    if (!isLocalDb) {
      parsed.searchParams.set('sslmode', 'verify-full');
    }
    return { connectionString: parsed.toString(), isLocalDb };
  } catch {
    return { connectionString: cleaned, isLocalDb };
  }
}

@Injectable()
export class RadarStorageService implements OnModuleDestroy {
  private readonly storePath: string;
  private readonly usePostgres: boolean;
  private pool: Pool | null = null;
  private schemaReady = false;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    @Optional() @Inject(RADAR_STORE_PATH) customStorePath?: string,
  ) {
    this.storePath =
      customStorePath ??
      path.resolve(import.meta.dirname, '../../data/sonda-store.json');
    const dbUrl = cleanEnvValue(process.env.DATABASE_URL);
    this.usePostgres = Boolean(dbUrl) && !customStorePath;
  }

  getStorageMode(): StorageMode {
    return this.usePostgres ? 'postgres' : 'json';
  }

  async load(): Promise<RadarStoreData | null> {
    if (this.usePostgres) {
      return this.loadFromPostgres();
    }
    return this.loadFromJson();
  }

  async save(data: RadarStoreData): Promise<void> {
    if (this.usePostgres) {
      await this.saveToPostgres(data);
      return;
    }
    await this.saveToJson(data);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  private async getPool(): Promise<Pool> {
    if (!this.pool) {
      const { connectionString, isLocalDb } = sanitizePostgresUrl(
        process.env.DATABASE_URL ?? '',
      );

      this.pool = new Pool({
        connectionString,
        ssl: isLocalDb ? false : { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 30000,
      });
    }

    if (!this.schemaReady) {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS radar_state (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.schemaReady = true;
    }

    return this.pool;
  }

  private async loadFromPostgres(): Promise<RadarStoreData | null> {
    try {
      const pool = await this.getPool();
      const res = await pool.query<{ payload: RadarStoreData }>(
        'SELECT payload FROM radar_state WHERE id = $1 LIMIT 1',
        [STATE_ROW_ID],
      );
      const row = res.rows[0];
      if (!row || !row.payload || !Array.isArray(row.payload.signals)) {
        return null;
      }
      return row.payload;
    } catch (err) {
      console.error('[RadarStorage] Postgres load error:', err);
      throw err;
    }
  }

  private async saveToPostgres(data: RadarStoreData): Promise<void> {
    try {
      const pool = await this.getPool();
      await pool.query(
        `
          INSERT INTO radar_state (id, payload, updated_at)
          VALUES ($1, $2::jsonb, NOW())
          ON CONFLICT (id)
          DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
        `,
        [STATE_ROW_ID, JSON.stringify(data)],
      );
    } catch (err) {
      console.error('[RadarStorage] Postgres save error:', err);
      throw err;
    }
  }

  private async loadFromJson(): Promise<RadarStoreData | null> {
    try {
      const raw = await readFile(this.storePath, 'utf8');
      const parsed = JSON.parse(raw) as RadarStoreData;
      if (parsed && Array.isArray(parsed.signals)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveToJson(data: RadarStoreData): Promise<void> {
    const payload = JSON.stringify(data, null, 2);
    this.writeQueue = this.writeQueue.then(async () => {
      await mkdir(path.dirname(this.storePath), { recursive: true });
      await writeFile(this.storePath, payload, 'utf8');
    });
    return this.writeQueue;
  }
}
