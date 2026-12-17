
import {
  Controller,
  Get,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';

import { ProjectsService } from './projects.service';

interface CreateProjectDto {
  name: string;
  status: string;
}

interface UpdateProjectDto {
  name?: string;
  status?: string;
}

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
  ) {}

  // Récupérer tous les projets
  @Get()
  getAllProjects() {
    return this.projectsService.getAllProjects();
  }

  // Récupérer les projets avec pagination
  @Get('paginated')
  getPaginatedProjects(
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    return this.projectsService.getPaginatedProjects(
      Number(page) || 1,
      Number(limit) || 5,
    );
  }

  // Créer un projet
  @Post()
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  createProject(
    @Body() createProjectDto: CreateProjectDto,
  ) {
    return this.projectsService.createProject(
      createProjectDto.name,
      createProjectDto.status,
    );
  }

  // Modifier un projet
  @Patch(':id')
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  updateProject(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.updateProject(
      Number(id),
      dto.name ?? '',
      dto.status ?? '',
    );
  }

  // Supprimer un projet
  @Delete(':id')
  deleteProject(@Param('id') id: string) {
    return this.projectsService.deleteProject(Number(id));
  }
}
