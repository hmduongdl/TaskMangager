import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProjectDto } from './dto/create-project.dto';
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

    findAll() {
        return this.projectsRepository.find({
            relations: {
                owner: true,
                tasks: true,
            },
            order: { name: 'ASC' },
        });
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
}
