import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { AuthUser } from '../src/common/types/auth-user.type';
import { Project } from '../src/projects/entities/project.entity';
import { Task } from '../src/tasks/entities/task.entity';
import { TaskPriority } from '../src/tasks/enums/task-priority.enum';
import { TaskStatus } from '../src/tasks/enums/task-status.enum';
import { User, UserRole } from '../src/users/entities/user.entity';
import { TestAppModule } from './test-app.module';

describe('Tasks (e2e)', () => {
    let app: INestApplication;
    let usersRepo: Repository<User>;
    let projectsRepo: Repository<Project>;
    let tasksRepo: Repository<Task>;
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
        tasksRepo = app.get(getRepositoryToken(Task));
    });

    afterEach(async () => {
        await app.close();
    });

    it('rejects update/delete when user is not project owner/admin', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner-task@test.com',
            password: 'x',
            fullName: 'Owner',
            avatar: null,
            role: UserRole.MEMBER,
        });
        const other = await usersRepo.save({
            id: randomUUID(),
            email: 'other-task@test.com',
            password: 'x',
            fullName: 'Other',
            avatar: null,
            role: UserRole.MEMBER,
        });

        const project = await projectsRepo.save({
            id: randomUUID(),
            name: 'P',
            ownerId: owner.id,
        });

        const task = await tasksRepo.save({
            id: randomUUID(),
            title: 'T1',
            description: null,
            status: TaskStatus.TODO,
            priority: TaskPriority.MEDIUM,
            dueDate: null,
            projectId: project.id,
            assigneeId: null,
        });

        currentUser = { sub: other.id, email: other.email, role: 'member' };

        await request(app.getHttpServer())
            .patch(`/api/tasks/${task.id}`)
            .send({ title: 'Hacked' })
            .expect(403);

        await request(app.getHttpServer())
            .delete(`/api/tasks/${task.id}`)
            .expect(403);
    });

    it('allows update/delete for project owner', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner-ok@test.com',
            password: 'x',
            fullName: 'OwnerOk',
            avatar: null,
            role: UserRole.MEMBER,
        });

        const project = await projectsRepo.save({
            id: randomUUID(),
            name: 'P2',
            ownerId: owner.id,
        });

        const task = await tasksRepo.save({
            id: randomUUID(),
            title: 'T2',
            description: null,
            status: TaskStatus.TODO,
            priority: TaskPriority.MEDIUM,
            dueDate: null,
            projectId: project.id,
            assigneeId: null,
        });

        currentUser = { sub: owner.id, email: owner.email, role: 'member' };

        await request(app.getHttpServer())
            .patch(`/api/tasks/${task.id}`)
            .send({ title: 'T2 Updated' })
            .expect(200)
            .then((res) => {
                expect(res.body.title).toBe('T2 Updated');
            });

        await request(app.getHttpServer())
            .delete(`/api/tasks/${task.id}`)
            .expect(200);
    });

    it('paginates and sorts tasks', async () => {
        const owner = await usersRepo.save({
            id: randomUUID(),
            email: 'owner-paginate@test.com',
            password: 'x',
            fullName: 'OwnerPaginate',
            avatar: null,
            role: UserRole.MEMBER,
        });
        const project = await projectsRepo.save({
            id: randomUUID(),
            name: 'P3',
            ownerId: owner.id,
        });
        currentUser = { sub: owner.id, email: owner.email, role: 'member' };

        await tasksRepo.save([
            {
                id: randomUUID(),
                title: 'C',
                description: null,
                status: TaskStatus.TODO,
                priority: TaskPriority.MEDIUM,
                dueDate: null,
                projectId: project.id,
                assigneeId: null,
            },
            {
                id: randomUUID(),
                title: 'A',
                description: null,
                status: TaskStatus.TODO,
                priority: TaskPriority.MEDIUM,
                dueDate: null,
                projectId: project.id,
                assigneeId: null,
            },
            {
                id: randomUUID(),
                title: 'B',
                description: null,
                status: TaskStatus.TODO,
                priority: TaskPriority.MEDIUM,
                dueDate: null,
                projectId: project.id,
                assigneeId: null,
            },
        ]);

        const res = await request(app.getHttpServer())
            .get('/api/tasks?page=1&limit=2&sortBy=title&sortOrder=ASC')
            .expect(200);

        expect(res.body.total).toBe(3);
        expect(res.body.items).toHaveLength(2);
        expect(res.body.items[0].title).toBe('A');
        expect(res.body.items[1].title).toBe('B');
    });
});
