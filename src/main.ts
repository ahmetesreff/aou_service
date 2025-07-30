import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService);
  const apiVersion = configService.get('API_VERSION') || 'v1';
  app.setGlobalPrefix(`api/${apiVersion}`);
  app.use(cookieParser());
  // CORS ayarları
  app.enableCors({
    origin: [
    'http://ahmetesrefkarabulut.com.tr',
    'http://92.44.186.226:3001',
    'http://192.168.1.61:3001',
    'http://92.44.186.226',
    'http://localhost:3001',
    'http://localhost:5173',
    'http://localhost:3001', 
    'http://bibsteknoloji.com:3001', 
    'http://89.252.142.246:3001', 
    'http://89.252.142.246:3002', 
    'http://bibsteknoloji.com:3002'
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Eğer cookie veya Authorization header kullanıyorsanız
  });

  // Global Interceptor
  app.useGlobalInterceptors(new ResponseInterceptor());

  // Global Exception Filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // validation pipe global
  app.useGlobalPipes(new ValidationPipe({ transform: true }));

  // Statik dosya sunumu
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // swagger
  const config = new DocumentBuilder()
    .setTitle('AOU API')
    .setDescription('Statik siteler ve yönetim paneli için REST API')
    .setVersion(apiVersion)
    .addBearerAuth()
    .build()
  ;
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(`api/${apiVersion}/docs`, app, document);

  console.log('Application started on port: ' + process.env.PORT);
  
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
