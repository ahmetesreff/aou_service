import { IsNotEmpty, IsInt, IsString, IsOptional, IsBoolean, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ContentData {
  @IsNotEmpty()
  @IsString()
  type: string;

  [key: string]: any;
}

export class CreateContentDto {
  @IsNotEmpty()
  @IsInt()
  pageSiteId: number;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @ValidateNested()
  @Type(() => ContentData)
  content: ContentData;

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