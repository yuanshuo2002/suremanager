import React, { useEffect, useState } from 'react';
import { Card, Button, Modal, Input, Select, TextArea, Badge, Table, TableRow, TableCell, SearchInput, EmptyState, Spinner, ConfirmDialog, ProgressBar } from '../../components/common';
import { projectService } from '../../services/project';
import { employeeService } from '../../services/employee';
import { PROJECT_STATUS_MAP, PRIORITY_MAP, Project, ProjectFormData } from '../../types';

const STATUS_OPTIONS = [
  { value: 'planning', label: '规划中' }, { value: 'active', label: '进行中' },
  { value: 'on_hold', label: '暂停' }, { value: 'completed', label: '已完成' }, { value: 'cancelled', label: '已取消' },
];
const PRIORITY_OPTIONS = [
  { value: 'low', label: '低' }, { value: 'medium', label: '中' }, { value: 'high', label: '高' }, { value: 'critical', label: '紧急' },
];

interface ProjectWithStats extends Project { total_tasks?: number; completed_tasks?: number; }

export const Projects: React.FC = () => {
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectWithStats | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<ProjectFormData>({
    project_code: '', name: '', description: '', status: 'planning', priority: 'medium',
    start_date: '', end_date: '', estimated_completion_date: '', product_manager_id: null,
  });
  const [employees, setEmployees] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [progressInput, setProgressInput] = useState('');

  useEffect(() => { loadProjects(); loadEmployees(); }, []);

  const loadProjects = async () => {
    try { setLoading(true); const data = await projectService.getWithTaskStats(); setProjects(data); }
    catch (error) { console.error('Failed to load projects:', error); }
    finally { setLoading(false); }
  };

  const loadEmployees = async () => {
    try { const data = await employeeService.getAll('created_at', 'DESC', 'all'); setEmployees(data); }
    catch (error) { console.error('Failed to load employees:', error); }
  };

  const handleSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    if (keyword.trim()) { const results = await projectService.search(keyword); setProjects(results as ProjectWithStats[]); }
    else { loadProjects(); }
  };

  const handleFilterStatus = async (status: string) => {
    setFilterStatus(status);
    if (status) { const results = await projectService.getByStatus(status); setProjects(results as ProjectWithStats[]); }
    else { loadProjects(); }
  };

  const openCreateModal = async () => {
    const nextCode = await projectService.generateNextCode();
    setIsEditing(false);
    setFormData({ project_code: nextCode, name: '', description: '', status: 'planning', priority: 'medium', start_date: '', end_date: '', estimated_completion_date: '', product_manager_id: null });
    setIsModalOpen(true);
  };

  const openEditModal = (project: ProjectWithStats) => {
    setSelectedProject(project); setIsEditing(true);
    setFormData({ project_code: project.project_code, name: project.name, description: project.description || '', status: project.status, priority: project.priority, start_date: project.start_date || '', end_date: project.end_date || '', estimated_completion_date: project.estimated_completion_date || '', product_manager_id: project.product_manager_id });
    setIsModalOpen(true);
  };

  const openViewModal = (project: ProjectWithStats) => { setSelectedProject(project); setProgressInput(project.progress_percentage.toString()); setIsViewModalOpen(true); };

  const handleSave = async () => {
    try { setSaving(true);
      if (isEditing && selectedProject) { await projectService.update(selectedProject.id, formData); }
      else { await projectService.create(formData); }
      setIsModalOpen(false); loadProjects();
    } catch (error) { console.error('Failed to save project:', error); }
    finally { setSaving(false); }
  };

  const handleUpdateProgress = async () => {
    if (selectedProject) {
      try {
        const progress = parseInt(progressInput, 10);
        if (!isNaN(progress) && progress >= 0 && progress <= 100) {
          await projectService.updateProgress(selectedProject.id, progress);
          loadProjects(); setIsViewModalOpen(false);
        }
      } catch (error) { console.error('Failed to update progress:', error); }
    }
  };

  const handleDelete = async () => {
    if (selectedProject) {
      try { await projectService.delete(selectedProject.id); setIsDeleteDialogOpen(false); setSelectedProject(null); loadProjects(); }
      catch (error) { console.error('Failed to delete project:', error); }
    }
  };

  if (loading) { return (<div className="flex items-center justify-center h-[60vh]"><Spinner size="lg" /></div>); }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-header-title">项目管理</h1>
          <p className="page-header-subtitle">管理项目进度和任务分配</p>
        </div>
        <Button onClick={openCreateModal}>+ 创建项目</Button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <SearchInput value={searchKeyword} onChange={handleSearch} placeholder="搜索项目名称、编号..." />
        <select value={filterStatus} onChange={(e) => handleFilterStatus(e.target.value)} className="filter-select">
          <option value="">全部状态</option>
          {STATUS_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
        </select>
      </div>

      {/* Project List */}
      <Card padding="none">
        {projects.length === 0 ? (
          <EmptyState icon="📁" title="暂无项目" description="创建第一个项目开始管理" action={<Button onClick={openCreateModal}>+ 创建项目</Button>} />
        ) : (
          <Table headers={['项目编号', '项目名称', '状态', '优先级', '进度', '任务', '操作']}>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="font-mono text-gray-500">{project.project_code}</TableCell>
                <TableCell>
                  <div className="font-medium text-gray-900">{project.name}</div>
                  <div className="text-sm text-gray-500 line-clamp-1">{project.description}</div>
                </TableCell>
                <TableCell><Badge style={{ backgroundColor: PROJECT_STATUS_MAP[project.status]?.color.split(' ')[0], color: PROJECT_STATUS_MAP[project.status]?.color.split(' ')[1] }}>{PROJECT_STATUS_MAP[project.status]?.label}</Badge></TableCell>
                <TableCell><Badge style={{ backgroundColor: PRIORITY_MAP[project.priority]?.color.split(' ')[0], color: PRIORITY_MAP[project.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[project.priority]?.label}</Badge></TableCell>
                <TableCell><div className="w-28"><ProgressBar value={project.progress_percentage} size="sm" showLabel /></div></TableCell>
                <TableCell className="text-gray-600">{project.completed_tasks || 0} / {project.total_tasks || 0}</TableCell>
                <TableCell>
                  <div className="action-btns">
                    <button onClick={() => openViewModal(project)} className="action-link">查看</button>
                    <button onClick={() => openEditModal(project)} className="action-link action-link-secondary">编辑</button>
                    <button onClick={() => { setSelectedProject(project); setIsDeleteDialogOpen(true); }} className="action-link action-link-danger">删除</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        )}
      </Card>

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isEditing ? '编辑项目' : '创建项目'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsModalOpen(false)}>取消</Button><Button onClick={handleSave} loading={saving}>{isEditing ? '保存' : '创建'}</Button></div>}>
        <div className="form-grid">
          <div className="form-row">
            <Input label="项目编号" value={formData.project_code} onChange={(e) => setFormData({ ...formData, project_code: e.target.value })} placeholder="例如: PRJ001" required />
            <Input label="项目名称" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="输入项目名称" required />
          </div>
          <div className="form-row">
            <Select label="状态" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} options={STATUS_OPTIONS} />
            <Select label="优先级" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} options={PRIORITY_OPTIONS} />
          </div>
          <div className="form-row">
            <Input label="开始日期" type="date" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} />
            <Input label="结束日期" type="date" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} />
          </div>
          <div className="form-row">
            <Input label="预计完成日期" type="date" value={formData.estimated_completion_date} onChange={(e) => setFormData({ ...formData, estimated_completion_date: e.target.value })} />
            <Select label="产品经理" value={formData.product_manager_id?.toString() || ''} onChange={(e) => setFormData({ ...formData, product_manager_id: e.target.value ? parseInt(e.target.value, 10) : null })} options={[{ value: '', label: '请选择' }, ...employees.map((emp) => ({ value: emp.id.toString(), label: emp.name }))]} />
          </div>
          <div className="form-row-full">
            <TextArea label="项目描述" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="输入项目详细描述..." rows={3} />
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="项目详情" size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsViewModalOpen(false)}>关闭</Button><Button onClick={handleUpdateProgress}>更新进度</Button></div>}>
        {selectedProject && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedProject.name}</h3>
                <p className="text-sm text-gray-500 font-mono">{selectedProject.project_code}</p>
              </div>
              <div className="flex gap-2">
                <Badge style={{ backgroundColor: PROJECT_STATUS_MAP[selectedProject.status]?.color.split(' ')[0], color: PROJECT_STATUS_MAP[selectedProject.status]?.color.split(' ')[1] }}>{PROJECT_STATUS_MAP[selectedProject.status]?.label}</Badge>
                <Badge style={{ backgroundColor: PRIORITY_MAP[selectedProject.priority]?.color.split(' ')[0], color: PRIORITY_MAP[selectedProject.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[selectedProject.priority]?.label}</Badge>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">项目进度</span>
                <span className="text-lg font-semibold text-blue-600">{selectedProject.progress_percentage}%</span>
              </div>
              <ProgressBar value={selectedProject.progress_percentage} size="lg" />
              <div className="mt-4">
                <label className="text-xs text-gray-500 mb-2 block">更新进度</label>
                <div className="flex items-center gap-2">
                  <input type="number" min="0" max="100" value={progressInput} onChange={(e) => setProgressInput(e.target.value)} className="input w-20" />
                  <span className="text-gray-500">%</span>
                </div>
              </div>
            </div>

            <div className="info-grid">
              <div className="info-item"><span className="info-label">开始日期</span><span className="info-value">{selectedProject.start_date || '未设置'}</span></div>
              <div className="info-item"><span className="info-label">结束日期</span><span className="info-value">{selectedProject.end_date || '未设置'}</span></div>
              <div className="info-item"><span className="info-label">预计完成日期</span><span className="info-value">{selectedProject.estimated_completion_date || '未设置'}</span></div>
              <div className="info-item"><span className="info-label">任务完成情况</span><span className="info-value">{selectedProject.completed_tasks || 0} / {selectedProject.total_tasks || 0} 已完成</span></div>
            </div>

            <div>
              <span className="info-label">项目描述</span>
              <p className="text-sm text-gray-700 mt-1">{selectedProject.description || '暂无描述'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog isOpen={isDeleteDialogOpen} onClose={() => setIsDeleteDialogOpen(false)} onConfirm={handleDelete} title="删除项目" message={`确定要删除项目 "${selectedProject?.name}" 吗？相关任务也会被删除。`} confirmText="删除" variant="danger" />
    </div>
  );
};

export default Projects;