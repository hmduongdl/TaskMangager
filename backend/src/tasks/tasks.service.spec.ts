import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/types/auth-user.type';
import { QueryTaskDto } from './dto/query-task.dto';
import { Task } from './entities/task.entity';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
    let service: TasksService;
    let repo: jest.Mocked<Repository<Task>>;

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [
                TasksService,
                {
                    provide: getRepositoryToken(Task),
                    useValue: {
                        create: jest.fn(),
                        save: jest.fn(),
                        findOne: jest.fn(),
                        remove: jest.fn(),
                        createQueryBuilder: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = moduleRef.get(TasksService);
        repo = moduleRef.get(getRepositoryToken(Task));
    });

    it('throws ForbiddenException when non-owner tries to update task', async () => {
        const task = {
            id: 't1',
            title: 'A',
            project: { ownerId: 'owner-1' },
        } as any as Task;

        jest.spyOn(service, 'findById').mockResolvedValue(task);

        const user: AuthUser = { sub: 'someone-else', email: 'a@b.com', role: 'member' };
        await expect(service.update('t1', { title: 'B' }, user)).rejects.toBeInstanceOf(
            ForbiddenException,
        );
        expect(repo.save).not.toHaveBeenCalled();
    });

    it('paginates and sorts when page/limit and sortBy provided', async () => {
        const qb: any = {
            leftJoinAndSelect: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            take: jest.fn().mockReturnThis(),
            getManyAndCount: jest
                .fn()
                .mockResolvedValue([[{ id: 't1' }, { id: 't2' }], 5]),
        };
        (repo.createQueryBuilder as jest.Mock).mockReturnValue(qb);

        const result: any = await service.findAll({
            page: 2,
            limit: 2,
            sortBy: 'title',
            sortOrder: 'DESC',
        } as QueryTaskDto);

        expect(qb.skip).toHaveBeenCalledWith(2);
        expect(qb.take).toHaveBeenCalledWith(2);
        expect(qb.orderBy).toHaveBeenCalledWith('task.title', 'DESC', undefined);
        expect(result).toEqual({
            items: [{ id: 't1' }, { id: 't2' }],
            total: 5,
            page: 2,
            limit: 2,
        });
    });
});
