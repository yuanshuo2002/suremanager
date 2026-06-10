import { ProductRequirement, DemandFormData } from '../types';
import api from '../services/api';
import { taskService } from './task';

class DemandService {
  async getAll(): Promise<ProductRequirement[]> {
    return api.getDemands();
  }

  async getById(id: number): Promise<ProductRequirement | null> {
    return api.getDemand(id);
  }

  async getByProjectId(projectId: number): Promise<ProductRequirement[]> {
    return api.getDemandsByProject(projectId);
  }

  async create(data: DemandFormData): Promise<ProductRequirement> {
    return api.createDemand(data);
  }

  async update(id: number, data: Partial<DemandFormData>): Promise<ProductRequirement> {
    return api.updateDemand(id, data);
  }

  async delete(id: number): Promise<void> {
    return api.deleteDemand(id);
  }

  async search(keyword: string): Promise<ProductRequirement[]> {
    const demands = await api.getDemands();
    const lowerKeyword = keyword.toLowerCase();
    return demands.filter(d =>
      d.title?.toLowerCase().includes(lowerKeyword) ||
      d.description?.toLowerCase().includes(lowerKeyword) ||
      d.requirement_code?.toLowerCase().includes(lowerKeyword)
    );
  }

  async getStats(): Promise<{ total: number }> {
    return api.getDemandStats();
  }

  async getByStatus(status: string): Promise<ProductRequirement[]> {
    const demands = await api.getDemands();
    return demands.filter(d => d.status === status);
  }

  async convertToTask(demandId: number, taskData: {
    task_code: string;
    title: string;
    description: string;
    project_id: number;
    priority: string;
    assignee_ids: number[];
  }): Promise<number> {
    const task = await taskService.create({
      task_code: taskData.task_code,
      project_id: taskData.project_id,
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority,
      assignee_ids: taskData.assignee_ids,
      status: 'todo'
    });

    await this.update(demandId, { status: 'approved' });

    return task.id;
  }

  async generateNextCode(): Promise<string> {
    return api.getNextDemandCode();
  }
}

export const demandService = new DemandService();