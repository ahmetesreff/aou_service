import { IsString, IsInt, IsOptional, IsEnum } from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsString()
  @IsEnum(['site_admin', 'editor'])
  @IsOptional()
  role?: string;

  @IsInt()
  @IsOptional()
  siteId?: number;
}