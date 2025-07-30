import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy, StrategyOptions } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    const secret = configService.get<string>('JWT_ACCESS_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET must be defined');
    }
    const opts: StrategyOptions = {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    };
    super(opts);
  }

  async validate(payload: any) {
    try {
      if (!payload.sub || !payload.role) {
        throw new UnauthorizedException('Token geçersiz');
      }
      const result = {
        userId: payload.sub,
        email: payload.email,
        role: payload.role as UserRole,
        siteId: payload.siteId,
      };
      return result;
    } catch (error) {
      throw error;
    }
  }
}