import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../common/types/auth-user.type';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectsService } from './projects.service';

type AuthenticatedRequest = Request & { user: AuthUser };

@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
    constructor(private readonly projectsService: ProjectsService) { }

    @Post()
    create(
        @Body() createProjectDto: CreateProjectDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.create(createProjectDto, request.user.sub);
    }

    @Get()
    findAll() {
        return this.projectsService.findAll();
    }

    @Get(':id')
    findById(@Param('id') id: string) {
        return this.projectsService.findById(id);
    }
}
