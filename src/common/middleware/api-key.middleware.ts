import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AppConfigService } from '../services/config.service';

@Injectable()
export class ApiKeyMiddleware implements NestMiddleware {
    constructor(private configService: AppConfigService) {}

    use(req: Request, res: Response, next: NextFunction) {
        const apiKey = req.headers['x-api-key'] as string;
        const validApiKey = this.configService.getApiKey();

        if (!apiKey || apiKey !== validApiKey) {
        throw new UnauthorizedException('Invalid or missing API Key');
        }

        next();
    }
}