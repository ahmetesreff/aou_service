import { Controller, Post, Body, UnauthorizedException, Res, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Request, Response } from 'express';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Kullanıcı girişi' })
  @ApiResponse({ status: 200, description: 'Login başarılı' })
  @ApiResponse({ status: 401, description: 'Yetkisiz' })
  async login(@Body() dto: LoginDto, @Res() res: Response) {
    const { access_token, refresh_token } = await this.authService.login(dto);
    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.json({ access_token });
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh token ile yeni access token alır' })
  @ApiResponse({ status: 200, description: 'Token yenilendi' })
  @ApiResponse({ status: 401, description: 'Yetkisiz' })
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token bulunamadı');
    }
    const { access_token, refresh_token } = await this.authService.refreshToken(refreshToken);
    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.json({ access_token });
  }

  @Post('clear-refresh-token')
  @ApiOperation({ summary: 'Refresh token cookiesini temizler' })
  @ApiResponse({ status: 200, description: 'Refresh token temizlendi' })
  async clearRefreshToken(@Res() res: Response) {
    await this.authService.clearRefreshToken();
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return res.json({ message: 'Refresh token temizlendi' });
  }
}