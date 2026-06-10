import { Task, TaskFormData, Employee } from '../types';
import api from '../services/api';

class TaskService {
  async getAll(): Promise<Task[]> {
    return api.getTasks();
  }

  async getById(id: number): Promise<Task | null> {
    return api.getTask(id);
  }

  async getByProjectId(projectId: number): Promise<Task[]> {
    return api.getTasksByProject(projectId);
  }

  async getByAssignee(employeeId: number): Promise<Task[]> {
    const tasks = await api.getTasks();
    return tasks.filter(t =>
      t.assignees?.some((a: Employee) => a.id === employeeId)
    ).sort((a, b) => {
      const dateA = a.due_date ? new Date(a.due_date).getTime() : Infinity;
      const dateB = b.due_date ? new Date(b.due_date).getTime() : Infinity;
      return dateA - dateB;
    });
  }

  async create(data: TaskFormData): Promise<Task> {
    return api.createTask(data);
  }

  async update(id: number, data: Partial<TaskFormData>): Promise<Task> {
    return api.updateTask(id, data);
  }

  async delete(id: number): Promise<void> {
    return api.deleteTask(id);
  }

  async search(keyword: string): Promise<Task[]> {
    const tasks = await api.getTasks();
    const lowerKeyword = keyword.toLowerCase();
    return tasks.filter(t =>
      t.title?.toLowerCase().includes(lowerKeyword) ||
      t.description?.toLowerCase().includes(lowerKeyword) ||
      t.task_code?.toLowerCase().includes(lowerKeyword)
    );
  }

  async getStats(): Promise<{ total: number; pending: number; completed: number }> {
    return api.getTaskStats();
  }

  async getAssignees(taskId: number): Promise<Employee[]> {
    const task = await api.getTask(taskId);
    return task?.assignees || [];
  }

  async assignEmployees(taskId: number, employeeIds: number[]): Promise<void> {
    return api.updateTask(taskId, { assignee_ids: employeeIds });
  }

  async getWithAssignees(taskId: number): Promise<Task & { assignees: Employee[] }> {
    return api.getTask(taskId);
  }

  async getAllWithAssignees(): Promise<(Task & { assignees: Employee[] })[]> {
    return api.getTasks();
  }

  async generateNextCode(): Promise<string> {
    return api.getNextTaskCode();
  }
}

export const taskService = new TaskService();