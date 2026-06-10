import React, { useEffect, useState } from 'react';
import { Card, StatCard, ProgressBar, Badge, Button, EmptyState, Spinner } from '../../components/common';
import { employeeService } from '../../services/employee';
import { projectService } from '../../services/project';
import { taskService } from '../../services/task';
import { demandService } from '../../services/demand';
import { TASK_STATUS_MAP, PRIORITY_MAP, PROJECT_STATUS_MAP } from '../../types';
import type { Employee, Project, Task, ProductRequirement } from '../../types';

interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  pendingTasks: number;
  completedTasks: number;
  totalEmployees: number;
  activeEmployees: number;
  totalDemands: number;
}

export const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0, activeProjects: 0, totalTasks: 0, pendingTasks: 0,
    completedTasks: 0, totalEmployees: 0, activeEmployees: 0, totalDemands: 0,
  });
  const [recentTasks, setRecentTasks] = useState<(Task & { assignees?: Employee[] })[]>([]);
  const [activeProjects, setActiveProjects] = useState<Project[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);

  useEffect(() => { loadDashboardData(); }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [employeeStats, projectStats, taskStats, demandStats] = await Promise.all([
        employeeService.getStats(), projectService.getStats(),
        taskService.getStats(), demandService.getStats(),
      ]);

      setStats({
        totalProjects: projectStats.total, activeProjects: projectStats.active,
        totalTasks: taskStats.total, pendingTasks: taskStats.pending,
        completedTasks: taskStats.completed, totalEmployees: employeeStats.total,
        activeEmployees: employeeStats.active, totalDemands: demandStats.total,
      });

      const allTasks = await taskService.getAllWithAssignees();
      setRecentTasks(allTasks.slice(0, 5));

      const projects = await projectService.getByStatus('active');
      setActiveProjects(projects.slice(0, 5));

      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const upcoming = allTasks.filter(t => t.status !== 'done' && t.due_date)
        .filter(t => { const d = new Date(t.due_date); return d >= today && d <= nextWeek; })
        .slice(0, 5);
      setUpcomingTasks(upcoming);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" />
          <p className="text-sm text-gray-500 mt-4">加载中...</p>
        </div>
      </div>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 6) return '夜深了';
    if (hour < 12) return '早上好';
    if (hour < 18) return '下午好';
    return '晚上好';
  };

  const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-title">{getGreeting()}，项目经理</h1>
        <p className="text-subtitle mt-1">{new Date().toLocaleDateString('zh-CN', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-section">
        <StatCard title="进行中项目" value={stats.activeProjects} icon="📁" color="primary" />
        <StatCard title="待处理任务" value={stats.pendingTasks}icon="⏳" color="warning" />
        <StatCard title="已完成任务" value={stats.completedTasks} icon="✓" color="success" />
        <StatCard title="团队成员" value={stats.activeEmployees} icon="👥" color="primary" />
      </div>

      {/* Main Content */}
      <div className="dashboard-grid-main">
        {/* Active Projects */}
        <Card title="进行中项目" padding="md" className="dashboard-card-full">
          {activeProjects.length === 0 ? (
            <EmptyState icon="📁" title="暂无进行中的项目" description="创建新项目开始管理工作" />
          ) : (
            <div className="module-list">
              {activeProjects.map((project) => (
                <div key={project.id} className="module-item">
                  <div className="module-item-icon">📁</div>
                  <div className="module-item-content">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 truncate">{project.name}</span>
                      <Badge variant="primary" size="sm">{PROJECT_STATUS_MAP[project.status]?.label}</Badge>
                    </div>
                    <p className="module-item-subtitle font-mono">{project.project_code}</p>
                  </div>
                  <div className="module-item-progress">
                    <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                      <span>进度</span>
                      <span className="font-medium">{project.progress_percentage}%</span>
                    </div>
                    <ProgressBar value={project.progress_percentage} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Quick Stats */}
        <Card title="项目统计" padding="md" className="dashboard-card-full">
          <div className="module-stats">
            <div className="module-stats-header">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-600">任务完成率</span>
                <span className="text-sm font-semibold text-gray-900">{completionRate}%</span>
              </div>
              <ProgressBar value={completionRate} color="success" />
            </div>
            <div className="module-divider" />
            <div className="module-stats-body">
              <p className="module-section-label">总览</p>
              <div className="module-stats-list">
                {[
                  { label: '总项目数', value: stats.totalProjects },
                  { label: '总任务数', value: stats.totalTasks },
                  { label: '产品需求', value: stats.totalDemands },
                ].map(item => (
                  <div key={item.label} className="module-stats-row">
                    <span className="text-sm text-gray-600">{item.label}</span>
                    <span className="text-sm font-medium text-gray-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent & Upcoming Tasks */}
      <div className="dashboard-grid-tasks">
        <Card title="最近任务" padding="md">
          {recentTasks.length === 0 ? (
            <EmptyState icon="✓" title="暂无任务" description="创建任务开始管理工作" />
          ) : (
            <div className="module-list">
              {recentTasks.map((task) => (
                <div key={task.id} className="module-item">
                  <div className="module-item-content">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{task.title}</span>
                      <Badge variant={task.status === 'done' ? 'success' : task.status === 'in_progress' ? 'primary' : 'default'} size="sm">
                        {TASK_STATUS_MAP[task.status]?.label}
                      </Badge>
                    </div>
                    <p className="module-item-subtitle font-mono">{task.task_code}</p>
                  </div>
                  {task.assignees && task.assignees.length > 0 && (
                    <div className="flex -space-x-2">
                      {task.assignees.slice(0, 3).map((a) => (
                        <div key={a.id} className="avatar avatar-blue text-xs" title={a.name}>{a.name.charAt(0)}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="即将到期" padding="md">
          {upcomingTasks.length === 0 ? (
            <EmptyState icon="🎉" title="暂无即将到期的任务" description="很好！没有紧急任务" />
          ) : (
            <div className="module-list">
              {upcomingTasks.map((task) => {
                const dueDate = new Date(task.due_date);
                const daysUntilDue = Math.ceil((dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                const isUrgent = daysUntilDue <= 2;

                return (
                  <div key={task.id} className={`module-item ${isUrgent ? 'module-item-urgent' : ''}`}>
                    <div className={`module-item-icon ${isUrgent ? 'icon-urgent' : 'icon-warning'}`}>
                      ⏰
                    </div>
                    <div className="module-item-content">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 truncate">{task.title}</span>
                        <Badge variant={isUrgent ? 'danger' : 'warning'} size="sm">{PRIORITY_MAP[task.priority]?.label}</Badge>
                      </div>
                      <p className="module-item-subtitle">
                        {daysUntilDue === 0 ? '今天到期' : daysUntilDue === 1 ? '明天到期' : `${daysUntilDue}天后到期`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;