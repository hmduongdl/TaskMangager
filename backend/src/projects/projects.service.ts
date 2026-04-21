import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/types/auth-user.type';
import { CreateProjectDto } from './dto/create-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
    constructor(
        @InjectRepository(Project)
        private readonly projectsRepository: Repository<Project>,
    ) { }

    create(createProjectDto: CreateProjectDto, defaultOwnerId: string) {
        const project = this.projectsRepository.create({
            name: createProjectDto.name,
            ownerId: createProjectDto.ownerId ?? defaultOwnerId,
        });
        return this.projectsRepository.save(project);
    }

    async findAll(query: QueryProjectDto = {}) {
        const qb = this.projectsRepository
            .createQueryBuilder('project')
            .leftJoinAndSelect('project.owner', 'owner')
            .leftJoinAndSelect('project.tasks', 'tasks')
            .distinct(true);

        const sortColumn = query.sortBy === 'id' ? 'project.id' : 'project.name';
        const sortOrder = query.sortOrder ?? 'ASC';
        qb.orderBy(sortColumn, sortOrder);

        const shouldPaginate = query.page !== undefined || query.limit !== undefined;
        if (!shouldPaginate) {
            return qb.getMany();
        }

        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();
        return { items, total, page, limit };
    }

    async findById(id: string) {
        const project = await this.projectsRepository.findOne({
            where: { id },
            relations: {
                owner: true,
                tasks: true,
            },
        });
        if (!project) {
            throw new NotFoundException('Project not found');
        }
        return project;
    }

    async update(id: string, updateProjectDto: UpdateProjectDto, user: AuthUser) {
        const project = await this.findById(id);

        if (user.role !== 'admin' && project.ownerId !== user.sub) {
            throw new ForbiddenException('You do not have permission to modify this project');
        }

        if (updateProjectDto.name !== undefined) {
            project.name = updateProjectDto.name;
        }

        if (updateProjectDto.ownerId !== undefined) {
            project.ownerId = updateProjectDto.ownerId;
        }

        return this.projectsRepository.save(project);
    }

    async remove(id: string, user: AuthUser) {
        const project = await this.findById(id);

        if (user.role !== 'admin' && project.ownerId !== user.sub) {
            throw new ForbiddenException('You do not have permission to modify this project');
        }

        await this.projectsRepository.remove(project);
        return { message: 'Project deleted successfully' };
    }
}
