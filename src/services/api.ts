const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://223.247.96.246:3001/api';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('suremanager_token');
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('suremanager_token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('suremanager_token');
  }

  getToken(): string | null {
    return this.token;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error?.message || 'Request failed');
    }

    return data.data;
  }

  // Auth
  async login(email: string, password: string) {
    const data = await this.request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.token);
    return data;
  }

  async register(email: string, password: string, name: string) {
    const data = await this.request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    this.setToken(data.token);
    return data;
  }

  async getMe() {
    return this.request<any>('/auth/me');
  }

  logout() {
    this.clearToken();
  }

  // Employees
  async getEmployees(params?: { sort?: string; order?: string; keyword?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.sort) searchParams.set('sort', params.sort);
    if (params?.order) searchParams.set('order', params.order);
    if (params?.keyword) searchParams.set('keyword', params.keyword);
    const query = searchParams.toString();
    return this.request<any[]>(`/employees${query ? '?' + query : ''}`);
  }

  async getEmployee(id: number) {
    return this.request<any>(`/employees/${id}`);
  }

  async createEmployee(data: any) {
    return this.request<any>('/employees', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateEmployee(id: number, data: any) {
    return this.request<any>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteEmployee(id: number) {
    return this.request<any>(`/employees/${id}`, { method: 'DELETE' });
  }

  async getEmployeeStats() {
    return this.request<{ total: number; active: number }>('/employees/stats/summary');
  }

  async getNextEmployeeCode() {
    const data = await this.request<{ code: string }>('/employees/code/next');
    return data.code;
  }

  // Projects
  async getProjects() {
    return this.request<any[]>('/projects');
  }

  async getProject(id: number) {
    return this.request<any>(`/projects/${id}`);
  }

  async createProject(data: any) {
    return this.request<any>('/projects', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateProject(id: number, data: any) {
    return this.request<any>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteProject(id: number) {
    return this.request<any>(`/projects/${id}`, { method: 'DELETE' });
  }

  async getProjectStats() {
    return this.request<{ total: number; active: number }>('/projects/stats/summary');
  }

  async getNextProjectCode() {
    const data = await this.request<{ code: string }>('/projects/code/next');
    return data.code;
  }

  // Tasks
  async getTasks() {
    return this.request<any[]>('/tasks');
  }

  async getTask(id: number) {
    return this.request<any>(`/tasks/${id}`);
  }

  async createTask(data: any) {
    return this.request<any>('/tasks', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateTask(id: number, data: any) {
    return this.request<any>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteTask(id: number) {
    return this.request<any>(`/tasks/${id}`, { method: 'DELETE' });
  }

  async getTasksByProject(projectId: number) {
    return this.request<any[]>(`/tasks/project/${projectId}`);
  }

  async getTaskStats() {
    return this.request<{ total: number; pending: number; completed: number }>('/tasks/stats/summary');
  }

  async getNextTaskCode() {
    const data = await this.request<{ code: string }>('/tasks/code/next');
    return data.code;
  }

  // Demands
  async getDemands() {
    return this.request<any[]>('/demands');
  }

  async getDemand(id: number) {
    return this.request<any>(`/demands/${id}`);
  }

  async createDemand(data: any) {
    return this.request<any>('/demands', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateDemand(id: number, data: any) {
    return this.request<any>(`/demands/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteDemand(id: number) {
    return this.request<any>(`/demands/${id}`, { method: 'DELETE' });
  }

  async getDemandsByProject(projectId: number) {
    return this.request<any[]>(`/demands/project/${projectId}`);
  }

  async getDemandStats() {
    return this.request<{ total: number }>('/demands/stats/summary');
  }

  async getNextDemandCode() {
    const data = await this.request<{ code: string }>('/demands/code/next');
    return data.code;
  }
}

export const api = new ApiClient();
export default api;
