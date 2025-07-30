import { Controller, Post, Get, UseGuards } from '@nestjs/common';
import { TestService } from './test.service';
import { AuthGuard } from '@nestjs/passport';
import { PermissionGuard, Permissions } from './permission/permission.guard';

@Controller('test')
export class TestController {
    constructor(private testService: TestService) {}

    @Post('site')
    async addTestSite() {
        return this.testService.addTestSite();
    }

    @Get('protected')
    @UseGuards(AuthGuard('jwt'), PermissionGuard)
    @Permissions('sites', 'read')
    async getProtected() {
        return { message: 'Bu bir JWT ve izin korumalı endpoint' };
    }
}