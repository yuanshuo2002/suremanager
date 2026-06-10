import React, { useEffect, useState } from 'react';
import { Card, Button, Modal, Input, Select, TextArea, Badge, Table, TableRow, TableCell, SearchInput, EmptyState, Spinner, ConfirmDialog } from '../../components/common';
import { demandService } from '../../services/demand';
import { projectService } from '../../services/project';
import { employeeService } from '../../services/employee';
import { DEMAND_STATUS_MAP, DEMAND_TYPE_OPTIONS, DEMAND_SOURCE_OPTIONS, PRIORITY_MAP, ProductRequirement, DemandFormData, Employee } from '../../types';

const STATUS_OPTIONS = [
  { value: 'proposed', label: '已提出' }, { value: 'approved', label: '已批准' },
  { value: 'in_progress', label: '进行中' }, { value: 'implemented', label: '已实现' }, { value: 'verified', label: '已验收' },
];
const PRIORITY_OPTIONS = [
  { value: 'low', label: '低' }, { value: 'medium', label: '中' }, { value: 'high', label: '高' }, { value: 'critical', label: '紧急' },
];

export const Demands: React.FC = () => {
  const [demands, setDemands] = useState<ProductRequirement[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDemand, setSelectedDemand] = useState<ProductRequirement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<DemandFormData>({
    requirement_code: '', project_id: 0, title: '', description: '', type: 'feature', status: 'proposed', priority: 'medium', source: '', acceptance_criteria: '',
  });
  const [convertFormData, setConvertFormData] = useState({
    task_code: '', title: '', description: '', priority: 'medium', assignee_ids: [] as number[],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [demandsData, projectsData, employeesData] = await Promise.all([
        demandService.getAll(), projectService.getAll(), employeeService.getAll('created_at', 'DESC', 'all'),
      ]);
      setDemands(demandsData); setProjects(projectsData); setEmployees(employeesData);
    } catch (error) { console.error('Failed to load data:', error); }
    finally { setLoading(false); }
  };

  const handleSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    if (keyword.trim()) { const results = await demandService.search(keyword); setDemands(results); }
    else { loadData(); }
  };

  const handleFilterStatus = async (status: string) => {
    setFilterStatus(status);
    if (status) { const results = await demandService.getByStatus(status); setDemands(results); }
    else { loadData(); }
  };

  const openCreateModal = async () => {
    const nextCode = await demandService.generateNextCode();
    setIsEditing(false);
    setFormData({ requirement_code: nextCode, project_id: projects[0]?.id || 0, title: '', description: '', type: 'feature', status: 'proposed', priority: 'medium', source: '', acceptance_criteria: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (demand: ProductRequirement) => {
    setSelectedDemand(demand); setIsEditing(true);
    setFormData({ requirement_code: demand.requirement_code, project_id: demand.project_id, title: demand.title, description: demand.description || '', type: demand.type, status: demand.status, priority: demand.priority, source: demand.source || '', acceptance_criteria: demand.acceptance_criteria || '' });
    setIsModalOpen(true);
  };

  const openViewModal = (demand: ProductRequirement) => { setSelectedDemand(demand); setIsViewModalOpen(true); };

  const openConvertModal = (demand: ProductRequirement) => {
    setSelectedDemand(demand);
    setConvertFormData({ task_code: `TSK${Date.now().toString().slice(-6)}`, title: demand.title, description: demand.description || '', priority: demand.priority, assignee_ids: [] });
    setIsConvertModalOpen(true);
  };

  const handleSave = async () => {
    try { setSaving(true);
      if (isEditing && selectedDemand) { await demandService.update(selectedDemand.id, formData); }
      else { await demandService.create(formData); }
      setIsModalOpen(false); loadData();
    } catch (error) { console.error('Failed to save demand:', error); }
    finally { setSaving(false); }
  };

  const handleConvertToTask = async () => {
    if (selectedDemand) {
      try { setSaving(true);
        await demandService.convertToTask(selectedDemand.id, {
          task_code: convertFormData.task_code, title: convertFormData.title, description: convertFormData.description,
          project_id: selectedDemand.project_id, priority: convertFormData.priority, assignee_ids: convertFormData.assignee_ids,
        });
        setIsConvertModalOpen(false); loadData();
      } catch (error) { console.error('Failed to convert demand:', error); }
      finally { setSaving(false); }
    }
  };

  const handleDelete = async () => {
    if (selectedDemand) {
      try { await demandService.delete(selectedDemand.id); setIsDeleteDialogOpen(false); setSelectedDemand(null); loadData(); }
      catch (error) { console.error('Failed to delete demand:', error); }
    }
  };

  if (loading) { return (<div className="flex items-center justify-center h-[60vh]"><Spinner size="lg" /></div>); }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-header-title">需求管理</h1>
          <p className="page-header-subtitle">管理产品需求和功能请求</p>
        </div>
        <Button onClick={openCreateModal}>+ 创建需求</Button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <SearchInput value={searchKeyword} onChange={handleSearch} placeholder="搜索需求名称、编号..." />
        <select value={filterStatus} onChange={(e) => handleFilterStatus(e.target.value)} className="filter-select">
          <option value="">全部状态</option>
          {STATUS_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
        </select>
      </div>

      {/* Demand List */}
      <Card padding="none">
        {demands.length === 0 ? (
          <EmptyState icon="📋" title="暂无需求" description="创建第一个产品需求开始管理" action={<Button onClick={openCreateModal}>+ 创建需求</Button>} />
        ) : (
          <Table headers={['需求编号', '需求标题', '项目', '类型', '状态', '优先级', '来源', '操作']}>
            {demands.map((demand) => (
              <TableRow key={demand.id}>
                <TableCell className="font-mono text-gray-500">{demand.requirement_code}</TableCell>
                <TableCell>
                  <div className="font-medium text-gray-900">{demand.title}</div>
                  <div className="text-sm text-gray-500 line-clamp-1">{demand.description}</div>
                </TableCell>
                <TableCell className="text-gray-600">{projects.find((p) => p.id === demand.project_id)?.name || '-'}</TableCell>
                <TableCell><Badge variant="default">{DEMAND_TYPE_OPTIONS.find((t) => t.value === demand.type)?.label || demand.type}</Badge></TableCell>
                <TableCell><Badge style={{ backgroundColor: DEMAND_STATUS_MAP[demand.status]?.color.split(' ')[0], color: DEMAND_STATUS_MAP[demand.status]?.color.split(' ')[1] }}>{DEMAND_STATUS_MAP[demand.status]?.label}</Badge></TableCell>
                <TableCell><Badge style={{ backgroundColor: PRIORITY_MAP[demand.priority]?.color.split(' ')[0], color: PRIORITY_MAP[demand.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[demand.priority]?.label}</Badge></TableCell>
                <TableCell className="text-gray-600">{DEMAND_SOURCE_OPTIONS.find((s) => s.value === demand.source)?.label || '-'}</TableCell>
                <TableCell>
                  <div className="action-btns">
                    <button onClick={() => openViewModal(demand)} className="action-link">查看</button>
                    <button onClick={() => openEditModal(demand)} className="action-link action-link-secondary">编辑</button>
                    <button onClick={() => openConvertModal(demand)} className="action-link" style={{ color: '#34c759' }}>转任务</button>
                    <button onClick={() => { setSelectedDemand(demand); setIsDeleteDialogOpen(true); }} className="action-link action-link-danger">删除</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        )}
      </Card>

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isEditing ? '编辑需求' : '创建需求'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsModalOpen(false)}>取消</Button><Button onClick={handleSave} loading={saving}>{isEditing ? '保存' : '创建'}</Button></div>}>
        <div className="form-grid">
          <div className="form-row">
            <Input label="需求编号" value={formData.requirement_code} onChange={(e) => setFormData({ ...formData, requirement_code: e.target.value })} placeholder="例如: REQ001" required />
            <Select label="所属项目" value={formData.project_id.toString()} onChange={(e) => setFormData({ ...formData, project_id: parseInt(e.target.value, 10) })} options={projects.map((p) => ({ value: p.id.toString(), label: p.name }))} />
          </div>
          <div className="form-row-full">
            <Input label="需求标题" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="输入需求标题" required />
          </div>
          <div className="form-row">
            <Select label="类型" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} options={DEMAND_TYPE_OPTIONS} />
            <Select label="状态" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} options={STATUS_OPTIONS} />
          </div>
          <div className="form-row">
            <Select label="优先级" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} options={PRIORITY_OPTIONS} />
            <Select label="来源" value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value })} options={[{ value: '', label: '请选择' }, ...DEMAND_SOURCE_OPTIONS]} />
          </div>
          <div className="form-row-full">
            <TextArea label="需求描述" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="详细描述需求内容..." rows={3} />
          </div>
          <div className="form-row-full">
            <TextArea label="验收标准" value={formData.acceptance_criteria} onChange={(e) => setFormData({ ...formData, acceptance_criteria: e.target.value })} placeholder="描述需求完成后的验收标准..." rows={2} />
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="需求详情" size="lg">
        {selectedDemand && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedDemand.title}</h3>
                <p className="text-sm text-gray-500 font-mono">{selectedDemand.requirement_code}</p>
              </div>
              <div className="flex gap-2">
                <Badge style={{ backgroundColor: DEMAND_STATUS_MAP[selectedDemand.status]?.color.split(' ')[0], color: DEMAND_STATUS_MAP[selectedDemand.status]?.color.split(' ')[1] }}>{DEMAND_STATUS_MAP[selectedDemand.status]?.label}</Badge>
                <Badge style={{ backgroundColor: PRIORITY_MAP[selectedDemand.priority]?.color.split(' ')[0], color: PRIORITY_MAP[selectedDemand.priority]?.color.split(' ')[1] }}>{PRIORITY_MAP[selectedDemand.priority]?.label}</Badge>
              </div>
            </div>
            <div className="info-grid">
              <div className="info-item"><span className="info-label">所属项目</span><span className="info-value">{projects.find((p) => p.id === selectedDemand.project_id)?.name || '-'}</span></div>
              <div className="info-item"><span className="info-label">类型</span><span className="info-value">{DEMAND_TYPE_OPTIONS.find((t) => t.value === selectedDemand.type)?.label || '-'}</span></div>
              <div className="info-item"><span className="info-label">来源</span><span className="info-value">{DEMAND_SOURCE_OPTIONS.find((s) => s.value === selectedDemand.source)?.label || '-'}</span></div>
              <div className="info-item"><span className="info-label">优先级</span><span className="info-value">{PRIORITY_MAP[selectedDemand.priority]?.label}</span></div>
            </div>
            <div><span className="info-label">需求描述</span><p className="text-sm text-gray-700 mt-1">{selectedDemand.description || '暂无描述'}</p></div>
            {selectedDemand.acceptance_criteria && (<div><span className="info-label">验收标准</span><p className="text-sm text-gray-700 mt-1">{selectedDemand.acceptance_criteria}</p></div>)}
            <div className="section-divider" />
            <div className="text-xs text-gray-400 space-y-1">
              <p>创建时间: {new Date(selectedDemand.created_at).toLocaleString('zh-CN')}</p>
              <p>更新时间: {new Date(selectedDemand.updated_at).toLocaleString('zh-CN')}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Convert to Task Modal */}
      <Modal isOpen={isConvertModalOpen} onClose={() => setIsConvertModalOpen(false)} title="需求转任务" size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsConvertModalOpen(false)}>取消</Button><Button onClick={handleConvertToTask} loading={saving}>创建任务</Button></div>}>
        {selectedDemand && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">将需求 <strong>"{selectedDemand.title}"</strong> 转换为任务</p>
            <div className="form-grid">
              <div className="form-row">
                <Input label="任务编号" value={convertFormData.task_code} onChange={(e) => setConvertFormData({ ...convertFormData, task_code: e.target.value })} placeholder="例如: TSK001" required />
                <Select label="优先级" value={convertFormData.priority} onChange={(e) => setConvertFormData({ ...convertFormData, priority: e.target.value })} options={PRIORITY_OPTIONS} />
              </div>
              <div className="form-row-full">
                <Input label="任务标题" value={convertFormData.title} onChange={(e) => setConvertFormData({ ...convertFormData, title: e.target.value })} placeholder="输入任务标题" required />
              </div>
              <div className="form-row-full">
                <TextArea label="任务描述" value={convertFormData.description} onChange={(e) => setConvertFormData({ ...convertFormData, description: e.target.value })} placeholder="任务详细描述..." rows={3} />
              </div>
              <div className="form-row-full">
                <label className="label">分配给</label>
                <div className="flex flex-wrap gap-2">
                  {employees.map((emp) => (
                    <label key={emp.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${convertFormData.assignee_ids.includes(emp.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="checkbox" checked={convertFormData.assignee_ids.includes(emp.id)} onChange={(e) => {
                        if (e.target.checked) { setConvertFormData({ ...convertFormData, assignee_ids: [...convertFormData.assignee_ids, emp.id] }); }
                        else { setConvertFormData({ ...convertFormData, assignee_ids: convertFormData.assignee_ids.filter((id) => id !== emp.id) }); }
                      }} className="rounded" />
                      <span className="text-sm">{emp.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog isOpen={isDeleteDialogOpen} onClose={() => setIsDeleteDialogOpen(false)} onConfirm={handleDelete} title="删除需求" message={`确定要删除需求 "${selectedDemand?.title}" 吗？`} confirmText="删除" variant="danger" />
    </div>
  );
};

export default Demands;