import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  // Récupérer tous les projets
  getAllProjects() {
    return this.prisma.project.findMany({
      orderBy: { id: 'asc' },
    });
  }

  // Récupérer les projets avec pagination
  async getPaginatedProjects(page = 1, limit = 5) {
    const currentPage = Math.max(1, Math.floor(Number(page) || 1));
    const pageSize = Math.min(
      50,
      Math.max(1, Math.floor(Number(limit) || 5)),
    );

    const skip = (currentPage - 1) * pageSize;

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        skip,
        take: pageSize,
        orderBy: { id: 'asc' },
      }),
      this.prisma.project.count(),
    ]);

    return {
      data: projects,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // Créer un projet
  createProject(name: string, status: string) {
    return this.prisma.project.create({
      data: {
        name,
        status,
      },
    });
  }

  // Modifier un projet
  async updateProject(id: number, name: string, status: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return this.prisma.project.update({
      where: { id },
      data: {
        name,
        status,
      },
    });
  }

  // Supprimer un projet
  async deleteProject(id: number) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.prisma.project.delete({
      where: { id },
    });

    return { message: 'Project deleted successfully' };
  }
}