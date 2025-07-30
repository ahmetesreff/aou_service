import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { ResponseDto } from '../dto/response.dto';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ResponseDto<T>> {
  private isResponseDto(data: any): boolean {
    return (
      data &&
      typeof data === 'object' &&
      'status' in data &&
      'data' in data &&
      'message' in data &&
      'error' in data &&
      'meta' in data
    );
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<ResponseDto<T>> {
    const request = context.switchToHttp().getRequest();
    const requestId = request?.meta?.requestId || uuidv4();
    const timestamp = new Date().toISOString();
    const version = '1.0';

    return next.handle().pipe(
      map((data) => {
        if (this.isResponseDto(data)) {
          return data;
        }
        return {
          status: 'success',
          data,
          message: null,
          error: null,
          meta: { timestamp, requestId, version },
        };
      }),
    );
  }
}