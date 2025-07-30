import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
    private readonly from: string;
    constructor(
        private mailerService: MailerService,
        private configService: ConfigService,
    ) {
        this.from = this.configService.getOrThrow('MAIL_FROM');
    }

    async sendMail(to: string, subject: string, text: string[]) {
        try {
            function escapeHtml(unsafe: string): string {
                return unsafe
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&#039;");
            }

            const htmlContent = `
                <table border="1" cellpadding="5" cellspacing="0">
                    <tbody>
                        ${text.map(item => `<tr><td>${escapeHtml(item)}</td></tr>`).join('')}
                    </tbody>
                </table>
            `;  // Note: escapeHtml düzeltildi (önceki hatalı replace'ler, &amp; vb.)

            const plainText = text.join('\n');

            // Debug log ekle
            console.log('Mailer sending to:', { to, subject, html: htmlContent, from: this.from });

            await this.mailerService.sendMail({
                to,
                from: this.from,
                subject,
                text: plainText,
                html: htmlContent,
            });
            console.log('Mail sent successfully');
            return 'Mail gönderildi';
        } catch (error) {
            console.error('Mail error:', error);
            throw error;
        }
    }
}