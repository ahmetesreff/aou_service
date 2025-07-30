import { Module } from '@nestjs/common';
import { CoreController } from './core.controller';
import { MailService } from './mail/mail.service';
import { MailerModule } from '@nestjs-modules/mailer';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PermissionModule } from 'src/permission/permission.module';

@Module({
  imports: [
    PermissionModule,
    ConfigModule.forRoot(),
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transport: {
          host: configService.get('MAIL_HOST'),
          port: configService.get<number>('MAIL_PORT'),
          secure: true, // Port 587 için false (STARTTLS)
          // requireTLS: false,
          auth: {
            user: configService.get('MAIL_USER'),
            pass: configService.get('MAIL_PASS'),
          },
          // tls: {
          //   rejectUnauthorized: false, // Self-signed cert için
          // },
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [CoreController],
  providers: [MailService],
  exports: [MailService],
})
export class CoreModule {}
