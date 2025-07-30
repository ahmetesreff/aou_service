import { IsOptional, IsString, IsEnum, IsInt, IsBoolean, ValidateNested, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

class ContentData {
  @IsNotEmpty()
  @IsString()
  type: string;

  [key: string]: any;
}

export class UpdateContentDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ContentData)
  content?: ContentData;

  @IsOptional()
  @IsInt()
  pageId?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  display?: boolean;

  @IsOptional()
  @IsInt()
  order?: number;
}