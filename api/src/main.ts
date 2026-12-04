import { existsSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

for (const candidate of [
  path.resolve(import.meta.dirname, '../.env'),
  path.resolve(process.cwd(), '.env'),
]) {
  if (existsSync(candidate)) {
    try {
      process.loadEnvFile(candidate);
      break;
    } catch {
      // Ignore unreadable env file
    }
  }
}

const { AppModule, ObserveInstrument } = await import('./app.module.js');

function resolveStaticTarget(): { dir: string; indexFile: string } | null {
  const candidates = [
    process.env.STATIC_DIR?.trim(),
    path.resolve(import.meta.dirname, '../../app/dist/app/browser'),
    path.resolve(process.cwd(), '../app/dist/app/browser'),
  ].filter((v): v is string => Boolean(v));

  for (const dir of candidates) {
    for (const indexFile of ['index.html', 'index.csr.html']) {
      if (existsSync(path.join(dir, indexFile))) {
        return { dir, indexFile };
      }
    }
  }
  return null;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableCors();
  app.setGlobalPrefix('api');

  const target = resolveStaticTarget();
  if (target) {
    app.useStaticAssets(target.dir, { index: target.indexFile, maxAge: '1h' });
    app.use(
      (
        req: { method: string; path: string },
        res: { sendFile: (filePath: string) => void },
        next: () => void,
      ) => {
        if (req.method !== 'GET' || req.path.startsWith('/api')) {
          return next();
        }
        res.sendFile(path.join(target.dir, target.indexFile));
      },
    );
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
