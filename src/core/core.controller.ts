import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { MailService } from './mail/mail.service';
import { Request } from 'express';
import { Permissions, PermissionGuard } from 'src/permission/permission.guard';
import { AuthGuard } from '@nestjs/passport';

function normalizeIp(ip: string): string {
  return ip.startsWith('::ffff:') ? ip.replace('::ffff:', '') : ip;
}

@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller('core')
export class CoreController {
    constructor(private mailService: MailService) {}

    @Post('send-mail')
    async sendMail(@Req() req: Request, @Body() body: { siteid: number; lang: string; formdata: { name: string; phone: string | number; email: string; sector: string; txt: string; frmCheck: boolean } }) {
        if (!body.formdata.email) {
            throw new Error('Gönderen email belirtilmedi!');
        }
        const to = 'yazilim1@bibsteknoloji.com'; // Sabit alıcı
        const subject = `Yeni Form Gönderimi - Site ID: ${body.siteid} - Dil: ${body.lang}`;
        
        // Güvenli IP alma
        let forwarded = req.headers['x-forwarded-for'];
        let clientIp: string;
        if (typeof forwarded === 'string') {
            clientIp = forwarded.split(',')[0].trim();
        } else if (Array.isArray(forwarded)) {
            clientIp = forwarded[0].trim();
        } else {
            clientIp = req.ip ?? 'Bilinmeyen IP';
        }
        const ip = normalizeIp(clientIp);
        
        // Log ekle (debug için, sonradan kaldır)
        console.log('Calculated IP:', ip);
        console.log('Req IP:', req.ip);
        console.log('Forwarded:', forwarded);
        
        const text = [
            `İsim: ${body.formdata.name}`,
            `Telefon: ${body.formdata.phone}`,
            `Email: ${body.formdata.email}`,
            `Sektör: ${body.formdata.sector}`,
            `Mesaj: ${body.formdata.txt}`,
            `Onay: ${body.formdata.frmCheck ? 'Evet' : 'Hayır'}`,
            `IP: ${ip}`
        ];
        return this.mailService.sendMail(to, subject, text);
    }
}