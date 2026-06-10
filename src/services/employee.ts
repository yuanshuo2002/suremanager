import { Employee, EmployeeFormData } from '../types';
import api from '../services/api';

class EmployeeService {
  async getAll(sortField: string = 'created_at', sortOrder: 'ASC' | 'DESC' = 'DESC', status: 'all' | 'active' | 'inactive' = 'active'): Promise<Employee[]> {
    return api.getEmployees({ sort: sortField, order: sortOrder, status });
  }

  async getById(id: number): Promise<Employee | null> {
    return api.getEmployee(id);
  }

  async create(data: EmployeeFormData): Promise<Employee> {
    return api.createEmployee(data);
  }

  async update(id: number, data: Partial<EmployeeFormData>): Promise<Employee> {
    return api.updateEmployee(id, data);
  }

  async updateStatus(id: number, isActive: boolean): Promise<Employee> {
    return api.updateEmployee(id, { is_active: isActive });
  }

  async delete(id: number): Promise<void> {
    return api.deleteEmployee(id);
  }

  async search(keyword: string, sortField: string = 'created_at', sortOrder: 'ASC' | 'DESC' = 'DESC', status: 'all' | 'active' | 'inactive' = 'active'): Promise<Employee[]> {
    const employees = await api.getEmployees({ sort: sortField, order: sortOrder, status });
    const lowerKeyword = keyword.toLowerCase();
    return employees.filter(e =>
      e.name?.toLowerCase().includes(lowerKeyword) ||
      e.email?.toLowerCase().includes(lowerKeyword) ||
      e.employee_id?.toLowerCase().includes(lowerKeyword)
    );
  }

  async getByRole(role: string): Promise<Employee[]> {
    const employees = await api.getEmployees({ status: 'active' });
    return employees.filter(e => e.role === role);
  }

  async getStats(): Promise<{ total: number; active: number }> {
    return api.getEmployeeStats();
  }

  async generateNextCode(): Promise<string> {
    return api.getNextEmployeeCode();
  }
}

export const employeeService = new EmployeeService();