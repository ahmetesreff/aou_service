import { RequestMeta } from '../common/dto/request.dto';

declare module 'express-serve-static-core' {
  interface Request {
    meta?: RequestMeta; // meta alanını opsiyonel olarak ekliyoruz
  }
}