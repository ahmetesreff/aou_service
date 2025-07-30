import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Site } from './entities/site.entity';

@Injectable()
export class TestService {
    constructor(
        @InjectRepository(Site)
        private siteRepository: Repository<Site>,
    ) {}

    async addTestSite() {
        try {
        console.log('Adding test site...');
        const site = this.siteRepository.create({
            name: 'Test Site',
            domain: 'test.com',
        });
        const savedSite = await this.siteRepository.save(site);
        console.log('Saved site:', savedSite);
        return savedSite;
        } catch (error) {
        console.error('Error saving site:', error);
        throw error;
        }
    }
}