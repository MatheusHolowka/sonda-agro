import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RadarStorageService } from './radar-storage.service.js';
import type { RadarStoreData } from './radar.types.js';

describe('RadarStorageService', () => {
  const originalDbUrl = process.env.DATABASE_URL;
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'sonda-storage-test-'));
  });

  afterEach(async () => {
    if (originalDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDbUrl;
    await rm(tempDir, { recursive: true, force: true });
  });

  it('uses json mode when DATABASE_URL is absent or customStorePath is given', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    const filePath = path.join(tempDir, 'store.json');
    const storage = new RadarStorageService(filePath);

    expect(storage.getStorageMode()).toBe('json');
    expect(await storage.load()).toBeNull();

    const data: RadarStoreData = {
      version: 1,
      lastProbeAt: null,
      signals: [],
      runs: [],
      aiDigest: null,
    };
    await storage.save(data);

    const loaded = await storage.load();
    expect(loaded).toEqual(data);
  });

  it('detects postgres mode when DATABASE_URL is set without customStorePath', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/sonda';
    const storage = new RadarStorageService();
    expect(storage.getStorageMode()).toBe('postgres');
    await storage.onModuleDestroy();
  });
});
