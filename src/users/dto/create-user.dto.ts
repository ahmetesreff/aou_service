import { IsString, IsNotEmpty, IsInt, IsOptional, IsEnum } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @IsEnum(['site_admin', 'editor'])
  @IsNotEmpty()
  role: string;

  @IsInt()
  @IsOptional()
  siteId?: number;
}