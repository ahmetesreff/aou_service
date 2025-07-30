import { Injectable, UnauthorizedException, InternalServerErrorException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UserRole } from '../common/enums/user-role.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private isInitializing = false;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async initializeSuperAdmin(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;
    const email = this.configService.get<string>('SUPER_ADMIN_EMAIL');
    const pass = this.configService.get<string>('SUPER_ADMIN_PASSWORD');
    if (!email || !pass) {
      throw new InternalServerErrorException(
        'SUPER_ADMIN_EMAIL ve SUPER_ADMIN_PASSWORD tanımlı olmalı',
      );
    }
    const existing = await this.usersService.getUserByEmail(email);
    if (!existing) {
      const dto: CreateUserDto = {
        email,
        password: pass,
        role: UserRole.SUPER_ADMIN,
        siteId: 0,
      };
      const sysUser = { role: UserRole.SUPER_ADMIN, id: 0, siteId: 0 };
      await this.usersService.createUser(dto, sysUser);
    }
    this.isInitializing = false;
  }

  async validateUser(email: string, password: string) {
    const user = await this.usersService.getUserByEmail(email);
    if (user && (await bcrypt.compare(password, user.password))) {
      return user;
    }
    return null;
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);
    if (!user) {
      throw new UnauthorizedException('Geçersiz kimlik bilgileri');
    }
    const payload = { sub: user.id, email: user.email, role: user.role, siteId: user.siteId ?? 0 };
    const tokens = {
      access_token: this.jwtService.sign(payload, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY') || '15m',
      }),
      refresh_token: this.jwtService.sign(payload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRY') || '7d',
      }),
    };
    return tokens;
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      const newPayload = {
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
        siteId: payload.siteId,
      };
      const tokens = {
        access_token: this.jwtService.sign(newPayload, {
          secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
          expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRY') || '15m',
        }),
        refresh_token: this.jwtService.sign(newPayload, {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRY') || '7d',
        }),
      };
      return tokens;
    } catch (error) {
      throw new UnauthorizedException('Geçersiz refresh token');
    }
  }

  async clearRefreshToken() {
    return { message: 'Refresh token temizlendi' };
  }
}