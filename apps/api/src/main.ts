import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module';

// Load apps/api/.env when present (Node's built-in loader; no dotenv needed). Real env vars win.
try {
  process.loadEnvFile();
} catch {
  // no .env file: rely on the environment
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  // Everything except /health lives under /api/v1 (docs/backend-plan.md §2).
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  // The web app calls the API from the browser too, with its session cookie.
  app.enableCors({
    origin: (process.env.WEB_ORIGINS ?? 'http://localhost:3000').split(',').map((o) => o.trim()),
    credentials: true,
  });
  // Behind Render/Fly/etc., trust the proxy so req.ip is the visitor's address.
  app.set('trust proxy', 1);
  await app.listen(process.env.PORT ?? 4000);
}
void bootstrap();
