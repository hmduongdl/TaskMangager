import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { AuthUser } from '../src/common/types/auth-user.type';
import { TestAppModule } from './test-app.module';

describe('AppController (e2e)', () => {
    let app: INestApplication<App>;
    let currentUser: AuthUser;

    beforeEach(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppModule],
        })
            .overrideGuard(JwtAuthGuard)
            .useValue({
                canActivate: (context: any) => {
                    const req = context.switchToHttp().getRequest();
                    req.user = currentUser;
                    return true;
                },
            })
            .compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                transform: true,
                forbidNonWhitelisted: true,
            }),
        );
        await app.init();
    });

    it('/api/projects (GET) returns 200', () => {
        currentUser = { sub: 'u1', email: 'u1@test.com', role: 'member' };
        return request(app.getHttpServer())
            .get('/api/projects')
            .expect(200);
    });

    afterEach(async () => {
        await app.close();
    });
});
