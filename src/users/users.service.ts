import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async createUser(dto: CreateUserDto, requestingUser: any) {
    if (
      requestingUser.role !== UserRole.SUPER_ADMIN &&
      requestingUser.role !== UserRole.SITE_ADMIN
    ) {
      throw new ForbiddenException('Kullanıcı oluşturma izniniz yok');
    }
    if (
      requestingUser.role === UserRole.SITE_ADMIN &&
      dto.siteId !== requestingUser.siteId
    ) {
      throw new ForbiddenException('Yalnızca kendi sitenize kullanıcı ekleyebilirsiniz');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = this.userRepository.create({ ...dto, password: hashedPassword });
    try {
      return await this.userRepository.save(user);
    } catch (err: any) {
      // PostgreSQL unique violation
      if (err.code === '23505') {
        throw new BadRequestException('Bu email zaten kullanılıyor');
      }
      throw err;
    }
  }

  async getUsers(requestingUser: any) {
    if (requestingUser.role === UserRole.SUPER_ADMIN) {
      return this.userRepository.find();
    } else if (requestingUser.role === UserRole.SITE_ADMIN) {
      return this.userRepository.find({ where: { siteId: requestingUser.siteId } });
    }
    throw new ForbiddenException('Kullanıcıları görüntüleme izniniz yok');
  }

  async getUserById(id: number) {
    try {
      const user = await this.userRepository.findOne({ where: { id } });
      if (!user) {
        throw new NotFoundException('Kullanıcı bulunamadı');
      }
      return user;
    } catch (error) {
      throw error;
    }
  }

  async getUserByEmail(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    return user || null;
  }

  async updateUser(id: number, dto: UpdateUserDto, requestingUser: any) {
    const user = await this.getUserById(id);
    const requestingUserId = parseInt(requestingUser.userId, 10);

    if (
      requestingUser.role !== UserRole.SUPER_ADMIN &&
      requestingUserId !== id
    ) {
      throw new ForbiddenException('Yalnızca kendi kullanıcınızı güncelleyebilirsiniz');
    }
    if (
      requestingUser.role === UserRole.SITE_ADMIN &&
      user.siteId !== requestingUser.siteId
    ) {
      throw new ForbiddenException('Yalnızca kendi sitenizdeki kullanıcıları güncelleyebilirsiniz');
    }

    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 10);
    }
    Object.assign(user, dto);
    return this.userRepository.save(user);
  }

  async deleteUser(id: number, requestingUser: any) {
    const user = await this.getUserById(id);

    if (
      requestingUser.role !== UserRole.SUPER_ADMIN &&
      user.siteId !== requestingUser.siteId
    ) {
      throw new ForbiddenException('Yalnızca kendi sitenizdeki kullanıcıları silebilirsiniz');
    }

    await this.userRepository.delete(id);
    return { message: 'Kullanıcı silindi' };
  }
}