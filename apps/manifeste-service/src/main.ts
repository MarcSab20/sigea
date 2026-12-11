import { NestFactory } from '@nestjs/core';
import { configurerOpenApi } from '@pegase/shared-openapi';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ManifesteServiceModule } from './manifeste-service.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(ManifesteServiceModule);
  const logger = new Logger('Bootstrap');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.setGlobalPrefix('api');
  // Documentation OpenAPI. Neutralisée en production sauf OPENAPI_ENABLED=1 :
  // voir configurerOpenApi(). À placer APRÈS setGlobalPrefix, sinon les chemins
  // documentés omettraient le préfixe /api.
  configurerOpenApi(app, {
    titre: 'PÉGASE — Service Manifestes',
    description: "API du service manifestes de PÉGASE (Planification, Embarquement, Gestion de l’Aérotransport et Suivi des Escales).",
  });

  const port = process.env.PORT ?? 3004;
  await app.listen(port);
  logger.log(`Manifeste Service PÉGASE running on port ${port}`);
}
bootstrap();