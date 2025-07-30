import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Site } from './entities/site.entity';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TestController } from './test.controller';
import { TestService } from './test.service';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { ApiKeyMiddleware } from './common/middleware/api-key.middleware';
import { PermissionModule } from './permission/permission.module';
import { ContentsModule } from './contents/contents.module';
import { PagesModule } from './pages/pages.module';
import { SitesModule } from './sites/sites.module';
import { AuthService } from './auth/auth.service';
import { ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from './users/users.module';
import { FilesModule } from './files/files.module';
import { CoreModule } from './core/core.module';

export function initializeApp(authService: AuthService) {
  return () => authService.initializeSuperAdmin();
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          name: 'default',
          ttl: configService.get<number>('RATE_LIMIT_TTL', 60000),
          limit: configService.get<number>('RATE_LIMIT_MAX', 100),
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST'),
        port: configService.get('DATABASE_PORT'),
        username: configService.get('DATABASE_USER'),
        password: configService.get('DATABASE_PASSWORD'),
        database: configService.get('DATABASE_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        migrationsRun: true,
        synchronize: true,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([Site]),
    AuthModule,
    CommonModule,
    PermissionModule,
    ContentsModule,
    SitesModule,
    PagesModule,
    UsersModule,
    FilesModule,
    CoreModule,
  ],
  controllers: [AppController, TestController],
  providers: [
    {
      provide: "APP_INITIALIZER",
      useFactory: initializeApp,
      inject: [AuthService],
    },
    AppService,
    TestService
  ],
})
export class AppModule implements NestModule {
  constructor(private authService: AuthService) {
    this.authService.initializeSuperAdmin();
  }
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ApiKeyMiddleware).forRoutes(TestController);
  }
}