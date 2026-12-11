// apps/liste-service/src/liste-service.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { SharedDatabaseModule } from '@pegase/shared-database';
import { AuditModule } from '@pegase/shared-audit';
import { MessagingModule } from '@pegase/shared-messaging';
import { IntegrityModule } from '@pegase/shared-integrity';
import { PotentialitesModule } from './potentialites/potentialites.module';
import { ListesModule } from './listes/listes.module';
import { CircuitModule } from './circuit/circuit.module';
import { HealthModule } from './health/health.module';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      publicKey: process.env.JWT_PUBLIC_KEY
        ? Buffer.from(process.env.JWT_PUBLIC_KEY, 'base64').toString('utf8')
        : '',
      verifyOptions: { algorithms: ['RS256'] },
    }),
    SharedDatabaseModule,
    AuditModule,
    MessagingModule,
    IntegrityModule,
    PotentialitesModule,
    ListesModule,
    CircuitModule,
    HealthModule,
  ],
  providers: [JwtStrategy],
})
export class ListeServiceModule {}