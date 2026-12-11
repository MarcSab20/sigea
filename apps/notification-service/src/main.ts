// apps/notification-service/src/main.ts
import { NestFactory } from '@nestjs/core';
import { configurerOpenApi } from '@pegase/shared-openapi';
import { ValidationPipe, Logger } from '@nestjs/common';
import { NotificationServiceModule } from './notification-service.module';
import { RedisIoAdapter } from './adapters/redis-io.adapter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(NotificationServiceModule);
  const logger = new Logger('Bootstrap');

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.setGlobalPrefix('api');

  // Adaptateur Redis pour Socket.IO — résilient : si Redis est injoignable,
  // on retombe sur l'adaptateur mémoire par défaut sans bloquer le démarrage.
  const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';
  try {
    const redisAdapter = new RedisIoAdapter(app);
    await redisAdapter.connectToRedis(redisUrl);
    app.useWebSocketAdapter(redisAdapter);
    logger.log('WebSocket : adaptateur Redis actif');
  } catch (e) {
    logger.warn(
      `WebSocket : adaptateur Redis indisponible (${(e as Error).message}) — repli mémoire`,
    );
  }
  // Documentation OpenAPI. Neutralisée en production sauf OPENAPI_ENABLED=1 :
  // voir configurerOpenApi(). À placer APRÈS setGlobalPrefix, sinon les chemins
  // documentés omettraient le préfixe /api.
  configurerOpenApi(app, {
    titre: 'PÉGASE — Service Notifications',
    description: "API du service notifications de PÉGASE (Planification, Embarquement, Gestion de l’Aérotransport et Suivi des Escales).",
  });


  const port = process.env.PORT ?? 3007;
  await app.listen(port);
  logger.log(`Notification Service PÉGASE running on port ${port}`);
}
bootstrap();
