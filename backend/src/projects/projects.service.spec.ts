import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/types/auth-user.type';
import { QueryProjectDto } from './dto/query-project.dto';
import { Project } from './entities/project.entity';
import { ProjectsService } from './projects.service';

describe('ProjectsService', () => {
    let service: ProjectsService;
    let repo: jest.Mocked<Repository<Project>>;

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [
                ProjectsService,
                {
                    provide: getRepositoryToken(Project),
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

        service = moduleRef.get(ProjectsService);
        repo = moduleRef.get(getRepositoryToken(Project));
    });

    it('throws ForbiddenException when non-owner tries to update', async () => {
        const project = { id: 'p1', name: 'A', ownerId: 'owner-1' } as Project;
        jest.spyOn(service, 'findById').mockResolvedValue(project);

        const user: AuthUser = { sub: 'someone-else', email: 'a@b.com', role: 'member' };

        await expect(service.update('p1', { name: 'B' }, user)).rejects.toBeInstanceOf(
            ForbiddenException,
        );
        expect(repo.save).not.toHaveBeenCalled();
    });

    it('allows admin to update', async () => {
        const project = { id: 'p1', name: 'A', ownerId: 'owner-1' } as Project;
        jest.spyOn(service, 'findById').mockResolvedValue(project);
        (repo.save as jest.Mock).mockResolvedValue({ ...project, name: 'B' });

        const user: AuthUser = { sub: 'admin-1', email: 'admin@b.com', role: 'admin' };
        const updated = await service.update('p1', { name: 'B' }, user);

        expect(repo.save).toHaveBeenCalledTimes(1);
        expect(updated.name).toBe('B');
    });

    it('returns array when no pagination is provided', async () => {
        const qb: any = {
            leftJoinAndSelect: jest.fn().mockReturnThis(),
            distinct: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue([{ id: 'p1' }]),
        };
        (repo.createQueryBuilder as jest.Mock).mockReturnValue(qb);

        const result = await service.findAll({} as QueryProjectDto);
        expect(qb.getMany).toHaveBeenCalledTimes(1);
        expect(Array.isArray(result)).toBe(true);
    });

    it('paginates when page/limit provided', async () => {
        const qb: any = {
            leftJoinAndSelect: jest.fn().mockReturnThis(),
            distinct: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            take: jest.fn().mockReturnThis(),
            getManyAndCount: jest.fn().mockResolvedValue([[{ id: 'p1' }, { id: 'p2' }], 10]),
        };
        (repo.createQueryBuilder as jest.Mock).mockReturnValue(qb);

        const result: any = await service.findAll({ page: 1, limit: 2, sortBy: 'name', sortOrder: 'DESC' });

        expect(qb.skip).toHaveBeenCalledWith(0);
        expect(qb.take).toHaveBeenCalledWith(2);
        expect(qb.getManyAndCount).toHaveBeenCalledTimes(1);

        expect(result).toEqual({
            items: [{ id: 'p1' }, { id: 'p2' }],
            total: 10,
            page: 1,
            limit: 2,
        });
    });
});
