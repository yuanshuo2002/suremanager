import React, { useEffect, useState } from 'react';
import { Card, Button, Modal, Input, Select, TextArea, Badge, Table, TableRow, TableCell, SearchInput, EmptyState, Spinner, ConfirmDialog, ProgressBar } from '../../components/common';
import { taskService } from '../../services/task';
import { projectService } from '../../services/project';
import { employeeService } from '../../services/employee';
import { TASK_STATUS_MAP, PRIORITY_MAP, Task, TaskFormData, Employee, KanbanColumn } from '../../types';

const STATUS_OPTIONS = [
  { value: 'todo', label: '待分配' }, { value: 'in_progress', label: '进行中' },
  { value: 'done', label: '已完成' }, { value: 'blocked', label: '已阻塞' },
];
const PRIORITY_OPTIONS = [
  { value: 'low', label: '低' }, { value: 'medium', label: '中' }, { value: 'high', label: '高' }, { value: 'critical', label: '紧急' },
];

export const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<(Task & { assignees: Employee[] })[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');
  const [dueDateFilter, setDueDateFilter] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<(Task & { assignees: Employee[] }) | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<TaskFormData>({
    task_code: '', project_id: 0, title: '', description: '', status: 'todo', priority: 'medium', estimated_hours: null, due_date: '', assignee_ids: [],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tasksData, projectsData, employeesData] = await Promise.all([
        taskService.getAllWithAssignees(), projectService.getAll(), employeeService.getAll('created_at', 'DESC', 'all'),
      ]);
      setTasks(tasksData); setProjects(projectsData); setEmployees(employeesData);
    } catch (error) { console.error('Failed to load data:', error); }
    finally { setLoading(false); }
  };

  const handleSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    if (keyword.trim()) {
      const results = await taskService.search(keyword);
      const resultsWithAssignees = await Promise.all(results.map((t) => taskService.getWithAssignees(t.id)));
      setTasks(resultsWithAssignees);
    } else { loadData(); }
  };

  const handleSortChange = (order: 'DESC' | 'ASC') => {
    setSortOrder(order);
    setTasks([...tasks].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return order === 'DESC' ? dateB - dateA : dateA - dateB;
    }));
  };

  const openCreateModal = async () => {
    const nextCode = await taskService.generateNextCode();
    setIsEditing(false);
    setFormData({ task_code: nextCode, project_id: projects[0]?.id || 0, title: '', description: '', status: 'todo', priority: 'medium', estimated_hours: null, due_date: '', assignee_ids: [] });
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task & { assignees: Employee[] }) => {
    setSelectedTask(task); setIsEditing(true);
    setFormData({ task_code: task.task_code, project_id: task.project_id, title: task.title, description: task.description || '', status: task.status, priority: task.priority, estimated_hours: task.estimated_hours, due_date: task.due_date || '', assignee_ids: task.assignees.map((a) => a.id) });
    setIsModalOpen(true);
  };

  const openViewModal = (task: Task & { assignees?: Employee[] }) => { setSelectedTask(task as Task & { assignees: Employee[] }); setIsViewModalOpen(true); };

  const handleSave = async () => {
    try { setSaving(true);
      if (isEditing && selectedTask) { await taskService.update(selectedTask.id, formData); }
      else { await taskService.create(formData); }
      setIsModalOpen(false); loadData();
    } catch (error) { console.error('Failed to save task:', error); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (taskId: number, newStatus: string) => {
    try { await taskService.update(taskId, { status: newStatus as any }); loadData(); }
    catch (error) { console.error('Failed to update task status:', error); }
  };

  const handleDelete = async () => {
    if (selectedTask) {
      try { await taskService.delete(selectedTask.id); setIsDeleteDialogOpen(false); setSelectedTask(null); loadData(); }
      catch (error) { console.error('Failed to delete task:', error); }
    }
  };

  const getKanbanColumns = (): KanbanColumn[] => {
    const columns: KanbanColumn[] = [
      { id: 'todo', title: '待分配', tasks: [] }, { id: 'in_progress', title: '进行中', tasks: [] },
      { id: 'done', title: '已完成', tasks: [] }, { id: 'blocked', title: '已阻塞', tasks: [] },
    ];
    filteredTasks.forEach((task) => { const column = columns.find((c) => c.id === task.status); if (column) column.tasks.push(task); });
    return columns;
  };

  const filteredTasks = tasks.filter((task) => {
    if (priorityFilter && task.priority !== priorityFilter) return false;
    if (assigneeFilter && !task.assignees.some((a) => a.id.toString() === assigneeFilter)) return false;
    if (dueDateFilter && task.due_date !== dueDateFilter) return false;
    return true;
  });

  // 获取所有唯一的截止日期
  const uniqueDueDates = [...new Set(tasks.map((t) => t.due_date).filter((d) => d))].sort();

  if (loading) { return (<div className="flex items-center justify-center h-[60vh]"><Spinner size="lg" /></div>); }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-header-title">任务管理</h1>
          <p className="page-header-subtitle">管理团队任务分配和进度</p>
        </div>
        <div className="action-btns">
          <div className="view-toggle">
            <button onClick={() => setViewMode('kanban')} className={`view-toggle-btn ${viewMode === 'kanban' ? 'active' : ''}`}>看板</button>
            <button onClick={() => setViewMode('list')} className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}>列表</button>
          </div>
          <Button onClick={openCreateModal}>+ 创建任务</Button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="filters-bar">
        <SearchInput value={searchKeyword} onChange={handleSearch} placeholder="搜索任务名称、编号..." />
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">优先级:</span>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="filter-select">
            <option value="">全部</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">负责人:</span>
          <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="filter-select">
            <option value="">全部</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id.toString()}>{emp.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">截止日期:</span>
          <select value={dueDateFilter} onChange={(e) => setDueDateFilter(e.target.value)} className="filter-select">
            <option value="">全部</option>
            {uniqueDueDates.map((date) => (
              <option key={date} value={date}>{new Date(date).toLocaleDateString('zh-CN')}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">排序:</span>
          <select value={sortOrder} onChange={(e) => handleSortChange(e.target.value as 'DESC' | 'ASC')} className="filter-select">
            <option value="DESC">最新添加</option>
            <option value="ASC">最早添加</option>
          </select>
        </div>
        {(priorityFilter || assigneeFilter || dueDateFilter) && (
          <button onClick={() => { setPriorityFilter(''); setAssigneeFilter(''); setDueDateFilter(''); }} className="text-sm text-blue-500 hover:text-blue-700">
            清除筛选
          </button>
        )}
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max">
            {getKanbanColumns().map((column) => (
              <div key={column.id} className="w-72 flex-shrink-0">
                <div className="bg-gray-100 rounded-t-lg px-4 py-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-gray-700">{column.title}</h3>
                    <span className="bg-gray-200 text-gray-600 text-xs px-2 py-0.5 rounded-full">{column.tasks.length}</span>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-b-lg p-2 min-h-[500px] space-y-2">
                  {column.tasks.map((task) => (
                    <div key={task.id} className="card p-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => openViewModal(task)}>
                      <div className="flex items-start justify-between mb-1">
                        <span className="text-xs font-mono text-gray-500">{task.task_code}</span>
                        <Badge style={{ backgroundColor: PRIORITY_MAP[task.priority]?.color.split(' ')[0], color: PRIORITY_MAP[task.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[task.priority]?.label}</Badge>
                      </div>
                      <h4 className="font-medium text-xs text-gray-900 mb-1 line-clamp-2">{task.title}</h4>
                      <div className="flex items-center justify-between">
                        <div className="flex -space-x-1">
                          {task.assignees?.slice(0, 3).map((assignee) => (
                            <div key={assignee.id} className="avatar avatar-blue text-xs w-5 h-5 text-[10px]" title={assignee.name}>{assignee.name.charAt(0)}</div>
                          ))}
                          {(!task.assignees || task.assignees.length === 0) && <span className="text-xs text-gray-400">未分配</span>}
                        </div>
                        <span className="text-xs text-gray-500">{task.due_date ? new Date(task.due_date).toLocaleDateString('zh-CN') : '-'}</span>
                      </div>
                    </div>
                  ))}
                  {column.tasks.length === 0 && <div className="text-center text-gray-400 py-8 text-sm">暂无任务</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <Card padding="none">
          {filteredTasks.length === 0 ? (
            <EmptyState icon="✓" title="暂无任务" description="创建第一个任务开始管理" action={<Button onClick={openCreateModal}>+ 创建任务</Button>} />
          ) : (
            <Table headers={['任务编号', '任务名称', '项目', '状态', '优先级', '负责人', '截止日期', '操作']}>
              {filteredTasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-mono text-gray-500">{task.task_code}</TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900">{task.title}</div>
                    <div className="text-sm text-gray-500 line-clamp-1">{task.description}</div>
                  </TableCell>
                  <TableCell className="text-gray-600">{projects.find((p) => p.id === task.project_id)?.name || '-'}</TableCell>
                  <TableCell><Badge style={{ backgroundColor: TASK_STATUS_MAP[task.status]?.color.split(' ')[0], color: TASK_STATUS_MAP[task.status]?.color.split(' ')[1] }}>{TASK_STATUS_MAP[task.status]?.label}</Badge></TableCell>
                  <TableCell><Badge style={{ backgroundColor: PRIORITY_MAP[task.priority]?.color.split(' ')[0], color: PRIORITY_MAP[task.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[task.priority]?.label}</Badge></TableCell>
                  <TableCell>
                    <div className="flex -space-x-2">
                      {task.assignees?.slice(0, 3).map((assignee) => (
                        <div key={assignee.id} className="avatar avatar-blue text-xs" title={assignee.name}>{assignee.name.charAt(0)}</div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-600">{task.due_date ? new Date(task.due_date).toLocaleDateString('zh-CN') : '-'}</TableCell>
                  <TableCell>
                    <div className="action-btns">
                      <button onClick={() => openViewModal(task)} className="action-link">查看</button>
                      <button onClick={() => openEditModal(task)} className="action-link action-link-secondary">编辑</button>
                      <button onClick={() => { setSelectedTask(task); setIsDeleteDialogOpen(true); }} className="action-link action-link-danger">删除</button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          )}
        </Card>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isEditing ? '编辑任务' : '创建任务'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsModalOpen(false)}>取消</Button><Button onClick={handleSave} loading={saving}>{isEditing ? '保存' : '创建'}</Button></div>}>
        <div className="form-grid">
          <div className="form-row">
            <Input label="任务编号" value={formData.task_code} onChange={(e) => setFormData({ ...formData, task_code: e.target.value })} placeholder="例如: TSK001" required />
            <Select label="所属项目" value={formData.project_id.toString()} onChange={(e) => setFormData({ ...formData, project_id: parseInt(e.target.value, 10) })} options={projects.map((p) => ({ value: p.id.toString(), label: p.name }))} />
          </div>
          <div className="form-row-full">
            <Input label="任务名称" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="输入任务名称" required />
          </div>
          <div className="form-row">
            <Select label="状态" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} options={STATUS_OPTIONS} />
            <Select label="优先级" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} options={PRIORITY_OPTIONS} />
          </div>
          <div className="form-row">
            <Input label="预计工时" type="number" value={formData.estimated_hours?.toString() || ''} onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value ? parseFloat(e.target.value) : null })} placeholder="小时" />
            <Input label="截止日期" type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} />
          </div>
          <div className="form-row-full">
            <TextArea label="任务描述" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="输入任务详细描述..." rows={3} />
          </div>
          <div className="form-row-full">
            <label className="label">分配给</label>
            <div className="flex flex-wrap gap-2">
              {employees.map((emp) => (
                <label key={emp.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${formData.assignee_ids.includes(emp.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input type="checkbox" checked={formData.assignee_ids.includes(emp.id)} onChange={(e) => {
                    if (e.target.checked) { setFormData({ ...formData, assignee_ids: [...formData.assignee_ids, emp.id] }); }
                    else { setFormData({ ...formData, assignee_ids: formData.assignee_ids.filter((id) => id !== emp.id) }); }
                  }} className="rounded" />
                  <span className="text-sm">{emp.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="任务详情" size="lg"
        footer={<div className="flex justify-between"><select value={selectedTask?.status} onChange={(e) => selectedTask && handleStatusChange(selectedTask.id, e.target.value)} className="filter-select"><option value="">选择状态</option>{STATUS_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}</select><div className="flex gap-2"><Button variant="secondary" onClick={() => setIsViewModalOpen(false)}>关闭</Button><Button onClick={() => { setIsViewModalOpen(false); openEditModal(selectedTask!); }}>编辑</Button></div></div>}>
        {selectedTask && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedTask.title}</h3>
                <p className="text-sm text-gray-500 font-mono">{selectedTask.task_code}</p>
              </div>
              <div className="flex gap-2">
                <Badge style={{ backgroundColor: TASK_STATUS_MAP[selectedTask.status]?.color.split(' ')[0], color: TASK_STATUS_MAP[selectedTask.status]?.color.split(' ')[1] }}>{TASK_STATUS_MAP[selectedTask.status]?.label}</Badge>
                <Badge style={{ backgroundColor: PRIORITY_MAP[selectedTask.priority]?.color.split(' ')[0], color: PRIORITY_MAP[selectedTask.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[selectedTask.priority]?.label}</Badge>
              </div>
            </div>
            <div className="info-grid">
              <div className="info-item"><span className="info-label">所属项目</span><span className="info-value">{projects.find((p) => p.id === selectedTask.project_id)?.name || '-'}</span></div>
              <div className="info-item"><span className="info-label">预计工时</span><span className="info-value">{selectedTask.estimated_hours ? `${selectedTask.estimated_hours}h` : '-'}</span></div>
              <div className="info-item"><span className="info-label">截止日期</span><span className="info-value">{selectedTask.due_date ? new Date(selectedTask.due_date).toLocaleDateString('zh-CN') : '未设置'}</span></div>
              <div className="info-item"><span className="info-label">负责人</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedTask.assignees.length > 0 ? selectedTask.assignees.map((assignee) => (
                    <span key={assignee.id} className="px-2 py-1 bg-blue-50 text-blue-600 rounded-full text-sm flex items-center gap-1">
                      <span className="avatar avatar-blue text-xs w-5 h-5">{assignee.name.charAt(0)}</span>{assignee.name}
                    </span>
                  )) : <span className="text-gray-400 text-sm">未分配</span>}
                </div>
              </div>
            </div>
            <div><span className="info-label">任务描述</span><p className="text-sm text-gray-700 mt-1">{selectedTask.description || '暂无描述'}</p></div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog isOpen={isDeleteDialogOpen} onClose={() => setIsDeleteDialogOpen(false)} onConfirm={handleDelete} title="删除任务" message={`确定要删除任务 "${selectedTask?.title}" 吗？`} confirmText="删除" variant="danger" />
    </div>
  );
};

export default Tasks;