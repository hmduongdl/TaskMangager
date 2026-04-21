import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { AuthUser } from '../src/common/types/auth-user.type';
import { Project } from '../src/projects/entities/project.entity';
import { User, UserRole } from '../src/users/entities/user.entity';
import { TestAppModule } from './test-app.module';

describe('Projects (e2e)', () => {
    let app: INestApplication;
    let usersRepo: Repository<User>;
    let projectsRepo: Repository<Project>;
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

        usersRepo = app.get(getRepositoryToken(User));
        projectsRepo = app.get(getRepositoryToken(Project));
    });

    afterEach(async () => {
        await app.close();
    });

    it('rejects update when user is not owner/admin', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner@test.com',
            password: 'x',
            fullName: 'Owner',
            avatar: null,
            role: UserRole.MEMBER,
        });
        const other = await usersRepo.save({
            id: randomUUID(),
            email: 'other@test.com',
            password: 'x',
            fullName: 'Other',
            avatar: null,
            role: UserRole.MEMBER,
        });

        const project = await projectsRepo.save({
            id: randomUUID(),
            name: 'Project A',
            ownerId: owner.id,
        });

        currentUser = { sub: other.id, email: other.email, role: 'member' };

        await request(app.getHttpServer())
            .patch(`/api/projects/${project.id}`)
            .send({ name: 'Hacked' })
            .expect(403);
    });

    it('allows update/delete for owner', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner2@test.com',
            password: 'x',
            fullName: 'Owner2',
            avatar: null,
            role: UserRole.MEMBER,
        });

        const project = await projectsRepo.save({
            id: randomUUID(),
            name: 'Project B',
            ownerId: owner.id,
        });

        currentUser = { sub: owner.id, email: owner.email, role: 'member' };

        await request(app.getHttpServer())
            .patch(`/api/projects/${project.id}`)
            .send({ name: 'Project B Updated' })
            .expect(200)
            .then((res) => {
                expect(res.body.name).toBe('Project B Updated');
            });

        await request(app.getHttpServer())
            .delete(`/api/projects/${project.id}`)
            .expect(200);
    });

    it('paginates and sorts projects', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner3@test.com',
            password: 'x',
            fullName: 'Owner3',
            avatar: null,
            role: UserRole.MEMBER,
        });
        currentUser = { sub: owner.id, email: owner.email, role: 'member' };

        await projectsRepo.save([
            { id: randomUUID(), name: 'C', ownerId: owner.id },
            { id: randomUUID(), name: 'A', ownerId: owner.id },
            { id: randomUUID(), name: 'B', ownerId: owner.id },
        ]);

        const res = await request(app.getHttpServer())
            .get('/api/projects?page=1&limit=2&sortBy=name&sortOrder=ASC')
            .expect(200);

        expect(res.body.total).toBe(3);
        expect(res.body.page).toBe(1);
        expect(res.body.limit).toBe(2);
        expect(res.body.items).toHaveLength(2);
        expect(res.body.items[0].name).toBe('A');
        expect(res.body.items[1].name).toBe('B');
    });
});
