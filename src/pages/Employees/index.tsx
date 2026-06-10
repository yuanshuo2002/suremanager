import React, { useEffect, useState } from 'react';
import { Card, Button, Modal, Input, Select, TextArea, Badge, Table, TableRow, TableCell, SearchInput, EmptyState, Spinner, ConfirmDialog } from '../../components/common';
import { employeeService } from '../../services/employee';
import { ROLE_OPTIONS, EXPERIENCE_LEVEL_OPTIONS, DEPARTMENT_OPTIONS, EMPLOYEE_SORT_OPTIONS, EMPLOYEE_STATUS_OPTIONS, Employee, EmployeeFormData } from '../../types';

export const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [sortValue, setSortValue] = useState('created_at_DESC');
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<EmployeeFormData>({
    employee_id: '', name: '', email: '', role: 'developer', department: 'development', skills: [], experience_level: 'mid', is_active: true,
  });
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState<number | null>(null);

  const getSortParams = (value: string): { field: string; order: 'ASC' | 'DESC' } => {
    if (!value || typeof value !== 'string') {
      return { field: 'created_at', order: 'DESC' };
    }
    const lastIndex = value.lastIndexOf('_');
    if (lastIndex <= 0) {
      return { field: 'created_at', order: 'DESC' };
    }
    const field = value.substring(0, lastIndex);
    const order: 'ASC' | 'DESC' = value.substring(lastIndex + 1).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    return { field, order };
  };

  useEffect(() => { loadEmployees(); }, []);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const { field, order } = getSortParams(sortValue);
      const keyword = searchKeyword.trim() || undefined;
      const data = keyword
        ? await employeeService.search(keyword, field, order, statusFilter)
        : await employeeService.getAll(field, order, statusFilter);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    const trimmed = keyword.trim();
    if (trimmed) {
      const { field, order } = getSortParams(sortValue);
      const results = await employeeService.search(trimmed, field, order, statusFilter);
      setEmployees(results);
    } else {
      loadEmployees();
    }
  };

  const handleSortChange = (value: string) => {
    setSortValue(value);
    loadEmployees();
  };

  const handleStatusChange = (value: 'active' | 'inactive' | 'all') => {
    setStatusFilter(value);
    loadEmployees();
  };

  const handleToggleStatus = async (employee: Employee) => {
    try {
      setTogglingStatus(employee.id);
      const newStatus = employee.is_active === 1 ? false : true;
      await employeeService.updateStatus(employee.id, newStatus);
      loadEmployees();
    } catch (error) {
      console.error('Failed to toggle status:', error);
    } finally {
      setTogglingStatus(null);
    }
  };

  const openCreateModal = async () => {
    const nextCode = await employeeService.generateNextCode();
    setIsEditing(false);
    setFormData({ employee_id: nextCode, name: '', email: '', role: 'developer', department: 'development', skills: [], experience_level: 'mid', is_active: true });
    setIsModalOpen(true);
  };

  const openEditModal = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsEditing(true);
    setFormData({
      employee_id: employee.employee_id, name: employee.name, email: employee.email || '',
      role: employee.role, department: employee.department || '',
      skills: employee.skills ? JSON.parse(employee.skills) : [], experience_level: employee.experience_level,
      is_active: employee.is_active === 1,
    });
    setIsModalOpen(true);
  };

  const openViewModal = (employee: Employee) => { setSelectedEmployee(employee); setIsViewModalOpen(true); };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (isEditing && selectedEmployee) {
        const updated = await employeeService.update(selectedEmployee.id, formData);
        setEmployees(employees.map((e) => e.id === updated.id ? updated : e));
      } else {
        const created = await employeeService.create(formData);
        setEmployees([created, ...employees]);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error('Failed to save employee:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (selectedEmployee) {
      try {
        await employeeService.delete(selectedEmployee.id);
        // 根据当前筛选状态决定是否从列表中移除
        if (statusFilter !== 'inactive') {
          setEmployees(employees.filter((e) => e.id !== selectedEmployee.id));
        } else {
          setEmployees(employees.map((e) => e.id === selectedEmployee.id ? { ...e, is_active: 0 } : e));
        }
        setIsDeleteDialogOpen(false);
        setSelectedEmployee(null);
      } catch (error) {
        console.error('Failed to delete employee:', error);
      }
    }
  };

  const addSkill = () => {
    if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
      setFormData({ ...formData, skills: [...formData.skills, skillInput.trim()] });
      setSkillInput('');
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({ ...formData, skills: formData.skills.filter((s) => s !== skill) });
  };

  const getRoleLabel = (role: string) => ROLE_OPTIONS.find((r) => r.value === role)?.label || role;
  const getLevelLabel = (level: string) => EXPERIENCE_LEVEL_OPTIONS.find((l) => l.value === level)?.label || level;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-header-title">员工管理</h1>
          <p className="page-header-subtitle">管理团队成员信息</p>
        </div>
        <Button onClick={openCreateModal}>+ 添加员工</Button>
      </div>

      {/* Search & Sort */}
      <div className="filters-bar">
        <SearchInput value={searchKeyword} onChange={handleSearch} placeholder="搜索员工姓名、邮箱、工号..." />
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-gray-500">状态:</span>
          <select value={statusFilter} onChange={(e) => handleStatusChange(e.target.value as 'active' | 'inactive' | 'all')} className="filter-select">
            {EMPLOYEE_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">排序:</span>
          <select value={sortValue} onChange={(e) => handleSortChange(e.target.value)} className="filter-select">
            {EMPLOYEE_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Employee List */}
      <Card padding="none">
        {employees.length === 0 ? (
          <EmptyState icon="👥" title="暂无员工" description="添加第一个团队成员开始管理" action={<Button onClick={openCreateModal}>+ 添加员工</Button>} />
        ) : (
          <Table headers={['工号', '姓名', '角色', '部门', '级别', '状态', '技能', '操作']}>
            {employees.map((employee) => (
              <TableRow key={employee.id}>
                <TableCell className="font-mono text-gray-500">{employee.employee_id}</TableCell>
                <TableCell>
                  <div className="font-medium text-gray-900">{employee.name}</div>
                  <div className="text-sm text-gray-500">{employee.email}</div>
                </TableCell>
                <TableCell><Badge variant="default">{getRoleLabel(employee.role)}</Badge></TableCell>
                <TableCell className="text-gray-600">{DEPARTMENT_OPTIONS.find((d) => d.value === employee.department)?.label || '-'}</TableCell>
                <TableCell><Badge variant="primary">{getLevelLabel(employee.experience_level)}</Badge></TableCell>
                <TableCell>
                  {togglingStatus === employee.id ? (
                    <Spinner size="sm" />
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleToggleStatus(employee); }}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        employee.is_active === 1
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {employee.is_active === 1 ? '在职' : '已离职'}
                    </button>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {employee.skills && JSON.parse(employee.skills).slice(0, 3).map((skill: string) => (
                      <span key={skill} className="px-2 py-0.5 bg-gray-100 rounded text-xs">{skill}</span>
                    ))}
                    {employee.skills && JSON.parse(employee.skills).length > 3 && (
                      <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">+{JSON.parse(employee.skills).length - 3}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="action-btns">
                    <button onClick={() => openViewModal(employee)} className="action-link">查看</button>
                    <button onClick={() => openEditModal(employee)} className="action-link action-link-secondary">编辑</button>
                    <button onClick={() => { setSelectedEmployee(employee); setIsDeleteDialogOpen(true); }} className="action-link action-link-danger">删除</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        )}
      </Card>

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isEditing ? '编辑员工' : '添加员工'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsModalOpen(false)}>取消</Button><Button onClick={handleSave} loading={saving}>{isEditing ? '保存' : '创建'}</Button></div>}>
        <div className="form-grid">
          <div className="form-row">
            <Input label="工号" value={formData.employee_id} onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })} placeholder="例如: EMP001" required />
            <Input label="姓名" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="输入员工姓名" required />
          </div>
          <div className="form-row">
            <Input label="邮箱" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="员工邮箱（选填）" />
            <Select label="角色" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} options={ROLE_OPTIONS} />
          </div>
          <div className="form-row">
            <Select label="部门" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} options={DEPARTMENT_OPTIONS} />
            <Select label="级别" value={formData.experience_level} onChange={(e) => setFormData({ ...formData, experience_level: e.target.value })} options={EXPERIENCE_LEVEL_OPTIONS} />
          </div>
          <div className="form-row">
            <Select label="状态" value={formData.is_active ? 'active' : 'inactive'} onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })} options={[
              { value: 'active', label: '在职' },
              { value: 'inactive', label: '已离职' },
            ]} />
          </div>
          <div className="form-row-full">
            <label className="label">技能标签</label>
            <div className="skills-container mb-2">
              {formData.skills.map((skill) => (
                <span key={skill} className="skill-tag">
                  {skill}
                  <button onClick={() => removeSkill(skill)} className="skill-tag-remove">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input type="text" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && addSkill()} placeholder="输入技能后按回车添加" className="input flex-1" />
              <Button variant="secondary" onClick={addSkill}>添加</Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="员工详情" size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsViewModalOpen(false)}>关闭</Button><Button variant="danger" onClick={() => { setIsViewModalOpen(false); setIsDeleteDialogOpen(true); }}>删除</Button><Button onClick={() => { setIsViewModalOpen(false); openEditModal(selectedEmployee!); }}>编辑</Button></div>}>
        {selectedEmployee && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="avatar avatar-blue text-xl">{selectedEmployee.name.charAt(0)}</div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedEmployee.name}</h3>
                <p className="text-gray-500">{getRoleLabel(selectedEmployee.role)}</p>
              </div>
            </div>
            <div className="info-grid">
              <div className="info-item"><span className="info-label">工号</span><span className="info-value">{selectedEmployee.employee_id}</span></div>
              <div className="info-item"><span className="info-label">邮箱</span><span className="info-value">{selectedEmployee.email || '-'}</span></div>
              <div className="info-item"><span className="info-label">部门</span><span className="info-value">{DEPARTMENT_OPTIONS.find((d) => d.value === selectedEmployee.department)?.label || '-'}</span></div>
              <div className="info-item"><span className="info-label">级别</span><span className="info-value">{getLevelLabel(selectedEmployee.experience_level)}</span></div>
              <div className="info-item">
                <span className="info-label">状态</span>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${selectedEmployee.is_active === 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {selectedEmployee.is_active === 1 ? '在职' : '已离职'}
                  </span>
                  <button
                    onClick={() => handleToggleStatus(selectedEmployee)}
                    disabled={togglingStatus === selectedEmployee.id}
                    className="text-xs text-blue-500 hover:text-blue-700 underline disabled:opacity-50"
                  >
                    {togglingStatus === selectedEmployee.id ? '切换中...' : selectedEmployee.is_active === 1 ? '转为离职' : '转为在职'}
                  </button>
                </div>
              </div>
            </div>
            <div>
              <span className="info-label">技能</span>
              <div className="skills-container mt-1">
                {selectedEmployee.skills && JSON.parse(selectedEmployee.skills).map((skill: string) => (
                  <span key={skill} className="px-3 py-1 bg-gray-100 rounded-full text-sm">{skill}</span>
                ))}
                {(!selectedEmployee.skills || JSON.parse(selectedEmployee.skills).length === 0) && (
                  <span className="text-gray-400 text-sm">暂无技能标签</span>
                )}
              </div>
            </div>
            <div className="section-divider" />
            <div className="text-xs text-gray-400 space-y-1">
              <p>创建时间: {new Date(selectedEmployee.created_at).toLocaleString('zh-CN')}</p>
              <p>更新时间: {new Date(selectedEmployee.updated_at).toLocaleString('zh-CN')}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog isOpen={isDeleteDialogOpen} onClose={() => setIsDeleteDialogOpen(false)} onConfirm={handleDelete} title="删除员工" message={`确定要删除员工 "${selectedEmployee?.name}" 吗？此操作不可撤销。`} confirmText="删除" variant="danger" />
    </div>
  );
};

export default Employees;