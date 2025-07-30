import { Module } from '@nestjs/common';
import { AppConfigService } from './services/config.service';

@Module({
    providers: [AppConfigService],
    exports: [AppConfigService],
})
export class CommonModule {}