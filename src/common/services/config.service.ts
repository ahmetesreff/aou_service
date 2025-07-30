import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
    constructor(private configService: ConfigService) {}

    getApiKey(): string {
        const key = this.configService.get<string>('API_KEY');
        if (!key) throw new Error('API_KEY is not defined');
        return key;
    }

    getJwtSecret(): string {
        const secret = this.configService.get<string>('JWT_ACCESS_SECRET');
        if (!secret) throw new Error('JWT_ACCESS_SECRET is not defined');
        return secret;
    }

    getSuperAdminKey(): string {
        const key = this.configService.get<string>('SUPER_ADMIN_KEY');
        if (!key) throw new Error('SUPER_ADMIN_KEY is not defined');
        return key;
    }
}