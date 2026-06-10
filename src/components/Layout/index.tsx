import React from 'react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const menuItems = [
  { id: 'dashboard', label: '仪表盘', icon: '📊' },
  { id: 'employees', label: '员工管理', icon: '👥' },
  { id: 'projects', label: '项目管理', icon: '📁' },
  { id: 'tasks', label: '任务管理', icon: '✅' },
  { id: 'demands', label: '需求管理', icon: '📋' },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  return (
    <aside className="w-56 bg-white border-r border-gray-200/50 flex flex-col h-full">
      {/* Navigation */}
      <nav className="flex-1 px-3 py-5">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`
                  sidebar-item ${isActive ? 'active' : ''}
                `}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span className="sidebar-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 mx-3 mb-4">
        <div className="text-center text-xs text-gray-400">
          SureManager v1.0
        </div>
      </div>
    </aside>
  );
};

interface LayoutProps {
  children: React.ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentPage, onNavigate }) => {
  return (
    <div className="h-screen flex bg-gray-50">
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;