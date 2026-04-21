import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../common/types/auth-user.type';
import { CreateProjectDto } from './dto/create-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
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
    findAll(@Query() query: QueryProjectDto) {
        return this.projectsService.findAll(query);
    }

    @Get(':id')
    findById(@Param('id') id: string) {
        return this.projectsService.findById(id);
    }

    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() updateProjectDto: UpdateProjectDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.update(id, updateProjectDto, request.user);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
        return this.projectsService.remove(id, request.user);
    }
}
