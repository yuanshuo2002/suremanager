import { Project, ProjectFormData } from '../types';
import api from '../services/api';

class ProjectService {
  async getAll(): Promise<Project[]> {
    return api.getProjects();
  }

  async getById(id: number): Promise<Project | null> {
    return api.getProject(id);
  }

  async create(data: ProjectFormData): Promise<Project> {
    return api.createProject(data);
  }

  async update(id: number, data: Partial<ProjectFormData>): Promise<Project> {
    return api.updateProject(id, data);
  }

  async updateProgress(id: number, progress: number): Promise<void> {
    return api.updateProject(id, { progress_percentage: progress });
  }

  async delete(id: number): Promise<void> {
    return api.deleteProject(id);
  }

  async search(keyword: string): Promise<Project[]> {
    const projects = await api.getProjects();
    const lowerKeyword = keyword.toLowerCase();
    return projects.filter(p =>
      p.name?.toLowerCase().includes(lowerKeyword) ||
      p.project_code?.toLowerCase().includes(lowerKeyword) ||
      p.description?.toLowerCase().includes(lowerKeyword)
    );
  }

  async getByStatus(status: string): Promise<Project[]> {
    const projects = await api.getProjects();
    return projects.filter(p => p.status === status);
  }

  async getStats(): Promise<{ total: number; active: number }> {
    return api.getProjectStats();
  }

  async getWithTaskStats(): Promise<any[]> {
    return api.getProjects();
  }

  async generateNextCode(): Promise<string> {
    return api.getNextProjectCode();
  }
}

export const projectService = new ProjectService();