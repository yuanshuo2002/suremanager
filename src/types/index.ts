// 数据库类型定义

export interface Employee {
  id: number;
  employee_id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  skills: string; // JSON string
  experience_level: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  project_code: string;
  name: string;
  description: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  start_date: string;
  end_date: string;
  estimated_completion_date: string;
  progress_percentage: number;
  product_manager_id: number | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: number;
  task_code: string;
  project_id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimated_hours: number | null;
  actual_hours: number | null;
  due_date: string;
  completed_at: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface TaskAssignment {
  id: number;
  task_id: number;
  employee_id: number;
  assigned_at: string;
  assigned_by: number | null;
  notes: string | null;
}

export interface ProductRequirement {
  id: number;
  project_id: number;
  requirement_code: string;
  title: string;
  description: string;
  type: 'feature' | 'bug_fix' | 'improvement' | 'technical_debt';
  status: 'proposed' | 'approved' | 'in_progress' | 'implemented' | 'verified';
  priority: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  acceptance_criteria: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

// UI 状态类型
export interface PageState {
  loading: boolean;
  error: string | null;
}

// 表单数据类型
export interface EmployeeFormData {
  employee_id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  skills: string[];
  experience_level: string;
  is_active: boolean;
}

export interface ProjectFormData {
  project_code: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  start_date: string;
  end_date: string;
  estimated_completion_date: string;
  product_manager_id: number | null;
}

export interface TaskFormData {
  task_code: string;
  project_id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  estimated_hours: number | null;
  due_date: string;
  assignee_ids: number[];
}

export interface DemandFormData {
  requirement_code: string;
  project_id: number;
  title: string;
  description: string;
  type: string;
  status: string;
  priority: string;
  source: string;
  acceptance_criteria: string;
}

// 统计数据类型
export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  pendingTasks: number;
  completedTasks: number;
  totalEmployees: number;
  activeEmployees: number;
  totalDemands: number;
}

// 任务看板列类型
export interface KanbanColumn {
  id: string;
  title: string;
  tasks: (Task & { assignees?: Employee[] })[];
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// 枚举映射
export const TASK_STATUS_MAP = {
  todo: { label: '待分配', color: 'bg-gray-100 text-gray-700' },
  in_progress: { label: '进行中', color: 'bg-blue-100 text-blue-700' },
  in_review: { label: '审核中', color: 'bg-yellow-100 text-yellow-700' },
  done: { label: '已完成', color: 'bg-green-100 text-green-700' },
  blocked: { label: '已阻塞', color: 'bg-red-100 text-red-700' },
} as const;

export const PROJECT_STATUS_MAP = {
  planning: { label: '规划中', color: 'bg-purple-100 text-purple-700' },
  active: { label: '进行中', color: 'bg-blue-100 text-blue-700' },
  on_hold: { label: '暂停', color: 'bg-yellow-100 text-yellow-700' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-700' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-700' },
} as const;

export const PRIORITY_MAP = {
  low: { label: '低', color: 'bg-gray-100 text-gray-600' },
  medium: { label: '中', color: 'bg-blue-100 text-blue-600' },
  high: { label: '高', color: 'bg-orange-100 text-orange-600' },
  critical: { label: '紧急', color: 'bg-red-100 text-red-600' },
} as const;

export const DEMAND_STATUS_MAP = {
  proposed: { label: '已提出', color: 'bg-gray-100 text-gray-700' },
  approved: { label: '已批准', color: 'bg-blue-100 text-blue-700' },
  in_progress: { label: '进行中', color: 'bg-yellow-100 text-yellow-700' },
  implemented: { label: '已实现', color: 'bg-green-100 text-green-700' },
  verified: { label: '已验收', color: 'bg-emerald-100 text-emerald-700' },
} as const;

export const ROLE_OPTIONS = [
  { value: 'developer', label: '开发工程师' },
  { value: 'designer', label: '设计师' },
  { value: 'tester', label: '测试工程师' },
  { value: 'product_manager', label: '产品经理' },
  { value: 'pm', label: '项目经理' },
  { value: 'devops', label: '运维工程师' },
  { value: 'data_analyst', label: '数据分析师' },
  { value: 'other', label: '其他' },
];

export const EXPERIENCE_LEVEL_OPTIONS = [
  { value: 'junior', label: '初级 (0-2年)' },
  { value: 'mid', label: '中级 (2-5年)' },
  { value: 'senior', label: '高级 (5年+)' },
];

export const DEPARTMENT_OPTIONS = [
  { value: 'development', label: '研发部' },
  { value: 'design', label: '设计部' },
  { value: 'product', label: '产品部' },
  { value: 'qa', label: '质量部' },
  { value: 'operations', label: '运营部' },
  { value: 'other', label: '其他' },
];

export const DEMAND_TYPE_OPTIONS = [
  { value: 'feature', label: '新功能' },
  { value: 'bug_fix', label: 'Bug修复' },
  { value: 'improvement', label: '功能优化' },
  { value: 'technical_debt', label: '技术债务' },
];

export const DEMAND_SOURCE_OPTIONS = [
  { value: 'customer', label: '客户反馈' },
  { value: 'internal', label: '内部需求' },
  { value: 'market_analysis', label: '市场分析' },
];

export const EMPLOYEE_SORT_OPTIONS = [
  { value: 'created_at_DESC', label: '加入时间（最新）' },
  { value: 'created_at_ASC', label: '加入时间（最早）' },
  { value: 'updated_at_DESC', label: '更新时间（最新）' },
  { value: 'updated_at_ASC', label: '更新时间（最早）' },
  { value: 'name_ASC', label: '姓名（A-Z）' },
  { value: 'name_DESC', label: '姓名（Z-A）' },
  { value: 'employee_id_ASC', label: '工号（升序）' },
  { value: 'employee_id_DESC', label: '工号（降序）' },
  { value: 'role_ASC', label: '角色' },
  { value: 'department_ASC', label: '部门' },
  { value: 'experience_level_DESC', label: '级别（高→低）' },
];

export const EMPLOYEE_STATUS_OPTIONS = [
  { value: 'active', label: '在职' },
  { value: 'inactive', label: '已离职' },
  { value: 'all', label: '全部' },
];