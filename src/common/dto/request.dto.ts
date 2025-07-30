import { ApiProperty } from '@nestjs/swagger';

export class RequestMeta {
  @ApiProperty({ example: 'client_req_123', description: 'İstemciden gelen isteğe özgü ID', nullable: true })
  requestId?: string;
}

export class RequestDto<T> {
  @ApiProperty({ description: 'İstek verisi' })
  data: T;

  @ApiProperty({ type: RequestMeta, description: 'İstek metadata’sı' })
  meta: RequestMeta;
}