import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateSiteDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  domain: string;
}