import { ApiProperty } from '@nestjs/swagger';

export class ErrorDetails {
  @ApiProperty({ example: 'field_name', description: 'Hatalı alan' })
  field?: string;

  @ApiProperty({ example: 'Invalid value', description: 'Hata detayı' })
  value?: any;
}

export class ErrorResponse {
  @ApiProperty({ example: 'UNAUTHORIZED', description: 'Hata kodu' })
  code: string;

  @ApiProperty({ type: ErrorDetails, nullable: true, description: 'Ek hata detayları' })
  details: ErrorDetails | null;
}

export class MetaResponse {
  @ApiProperty({ example: '2025-05-23T09:20:00.000Z', description: 'Zaman damgası' })
  timestamp: string;

  @ApiProperty({ example: 'req_123456789', description: 'İsteğe özgü ID' })
  requestId: string;

  @ApiProperty({ example: '1.0', description: 'API versiyonu' })
  version: string;
}

export class ResponseDto<T> {
  @ApiProperty({ example: 'success', enum: ['success', 'error'], description: 'Yanıt durumu' })
  status: 'success' | 'error';

  @ApiProperty({ description: 'Yanıt verisi', nullable: true })
  data: T | null;

  @ApiProperty({ example: 'İşlem başarılı', description: 'Açıklayıcı mesaj', nullable: true })
  message: string | null;

  @ApiProperty({ type: ErrorResponse, nullable: true, description: 'Hata bilgileri' })
  error: ErrorResponse | null;

  @ApiProperty({ type: MetaResponse, description: 'Metadata' })
  meta: MetaResponse;
}