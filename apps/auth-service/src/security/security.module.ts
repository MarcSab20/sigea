import { Module } from '@nestjs/common';
import { SecurityService } from './security.service';
import { SharedDatabaseModule } from '@pegase/shared-database';

@Module({ imports: [SharedDatabaseModule], providers: [SecurityService], exports: [SecurityService] })
export class SecurityModule {}