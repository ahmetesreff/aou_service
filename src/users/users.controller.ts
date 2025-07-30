import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from '../permission/permission.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  ApiOperation,
  ApiTags,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Yeni kullanıcı oluşturur' })
  @ApiResponse({ status: 200, description: 'Kullanıcı başarıyla oluşturuldu' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('users', 'create')
  @UseGuards(PermissionGuard)
  async createUser(@Body() body: CreateUserDto, @Request() req) {
    return this.usersService.createUser(body, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Tüm kullanıcıları listeler' })
  @ApiResponse({ status: 200, description: 'Kullanıcılar başarıyla alındı' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('users', 'read')
  @UseGuards(PermissionGuard)
  async getUsers(@Request() req) {
    return this.usersService.getUsers(req.user);
  }

  @Get('me')
  @ApiOperation({ summary: 'Mevcut kullanıcının bilgilerini getirir' })
  @ApiResponse({ status: 200, description: 'Kullanıcı bilgileri başarıyla alındı' })
  @ApiResponse({ status: 401, description: 'Yetkisiz erişim' })
  async getCurrentUser(@Request() req) {
    try {
      const user = await this.usersService.getUserById(req.user.userId);
      return user;
    } catch (error) {
      throw error;
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Belirli bir kullanıcıyı getirir' })
  @ApiResponse({ status: 200, description: 'Kullanıcı başarıyla alındı' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('users', 'read')
  @UseGuards(PermissionGuard)
  async getUser(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getUserById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Kullanıcıyı günceller' })
  @ApiResponse({ status: 200, description: 'Kullanıcı başarıyla güncellendi' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('users', 'update')
  @UseGuards(PermissionGuard)
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUserDto,
    @Request() req,
  ) {
    return this.usersService.updateUser(id, body, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Kullanıcıyı siler' })
  @ApiResponse({ status: 200, description: 'Kullanıcı başarıyla silindi' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('users', 'delete')
  @UseGuards(PermissionGuard)
  async deleteUser(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.usersService.deleteUser(id, req.user);
  }
}
