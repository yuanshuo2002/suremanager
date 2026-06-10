import React from 'react';

// Button Component - Apple Style
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  icon,
  ...props
}) => {
  const sizes = {
    sm: 'btn-sm',
    md: 'btn-md',
    lg: 'btn-lg',
  };

  return (
    <button
      className={`btn btn-${variant} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="spinner mr-2" />
      ) : icon ? (
        <span className="mr-2">{icon}</span>
      ) : null}
      {children}
    </button>
  );
};

// Card Component - Apple Style
interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, subtitle, actions, padding = 'lg' }) => {
  const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' };

  return (
    <div className={`card ${className}`}>
      {(title || actions) && (
        <div className="px-5 py-4 border-b border-gray-100/60">
          <div className="flex items-center justify-between">
            <div>
              {title && <h3 className="text-base font-semibold text-gray-800">{title}</h3>}
              {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        </div>
      )}
      <div className={paddings[padding]}>{children}</div>
    </div>
  );
};

// Modal Component - Apple Style
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, subtitle, children, footer, size = 'md' }) => {
  if (!isOpen) return null;

  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-2xl w-full ${sizes[size]} max-h-[85vh] flex flex-col animate-scale-in`}>
        <div className="modal-header">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-800">{title}</h2>
              {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
            </div>
            <button onClick={onClose} className="p-1.5 -m-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        <div className="modal-body flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

// Badge Component - Apple Style
interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  dot?: boolean;
  style?: { backgroundColor?: string; color?: string };
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', size = 'sm', dot = false, style }) => {
  const variants = {
    default: 'badge badge-gray',
    primary: 'badge badge-blue',
    success: 'badge badge-green',
    warning: 'badge badge-orange',
    danger: 'badge badge-red',
    info: 'badge badge-blue',
  };

  const sizes = { sm: 'px-2 py-0.5 text-xs', md: 'px-2.5 py-1 text-sm' };

  if (style) {
    return (
      <span className={`badge ${sizes[size]}`} style={style}>
        {children}
      </span>
    );
  }

  return (
    <span className={`${variants[variant]} ${sizes[size]}`}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />}
      {children}
    </span>
  );
};

// Input Component - Apple Style
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, error, hint, icon, className = '', ...props }) => (
  <div className="space-y-1.5">
    {label && <label className="label">{label}</label>}
    <div className="relative">
      {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</div>}
      <input className={`input ${icon ? 'pl-10' : ''} ${error ? 'input-error' : ''} ${className}`} {...props} />
    </div>
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    {hint && !error && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

// Select Component - Apple Style
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
}

export const Select: React.FC<SelectProps> = ({ label, error, hint, options, className = '', ...props }) => (
  <div className="space-y-1.5">
    {label && <label className="label">{label}</label>}
    <select className={`select ${error ? 'input-error' : ''} ${className}`} {...props}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    {hint && !error && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

// TextArea Component - Apple Style
interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ label, error, hint, className = '', ...props }) => (
  <div className="space-y-1.5">
    {label && <label className="label">{label}</label>}
    <textarea className={`textarea ${error ? 'input-error' : ''} ${className}`} {...props} />
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    {hint && !error && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

// Loading Spinner - Apple Style
export const Spinner: React.FC<{ size?: 'sm' | 'md' | 'lg'; className?: string }> = ({ size = 'md', className = '' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-8 h-8' };
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`spinner ${sizes[size]}`} />
    </div>
  );
};

// Empty State - Apple Style
interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon = '📭', title, description, action }) => (
  <div className="empty-state">
    <div className="empty-state-icon">{icon}</div>
    <h3 className="empty-state-title">{title}</h3>
    {description && <p className="empty-state-description">{description}</p>}
    {action}
  </div>
);

// Table Component - Apple Style
interface TableProps {
  headers: string[];
  children: React.ReactNode;
  compact?: boolean;
}

export const Table: React.FC<TableProps> = ({ headers, children, compact = false }) => (
  <div className="table-container -mx-6">
    <table className="w-full">
      <thead>
        <tr className="bg-gray-50/80">
          {headers.map((header, idx) => (
            <th key={idx} className="table-header">{header}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

interface TableRowProps {
  children: React.ReactNode;
  onClick?: () => void;
}

export const TableRow: React.FC<TableRowProps> = ({ children, onClick }) => (
  <tr className="table-row cursor-pointer" onClick={onClick}>
    {children}
  </tr>
);

interface TableCellProps {
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export const TableCell: React.FC<TableCellProps> = ({ children, className = '', compact = false }) => (
  <td className={`table-cell ${className}`}>{children}</td>
);

// Progress Bar - Apple Style
interface ProgressBarProps {
  value: number;
  max?: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ value, max = 100, showLabel = false, size = 'md', color = 'primary' }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  const colors = { primary: 'progress-fill-blue', success: 'progress-fill-green', warning: 'badge-orange', danger: 'badge-red' };
  const heights = { sm: 'h-1', md: 'h-1.5', lg: 'h-2' };

  return (
    <div className="progress-container">
      <div className={`progress-bar ${heights[size]}`}>
        <div className={`progress-fill ${colors[color]}`} style={{ width: `${percentage}%` }} />
      </div>
      {showLabel && <span className="text-xs text-gray-500 mt-1 block">{Math.round(percentage)}%</span>}
    </div>
  );
};

// Search Input - Apple Style
interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({ value, onChange, placeholder = '搜索...', className = '' }) => (
  <div className={`search-bar ${className}`}>
    <svg className="search-icon w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
    <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="search-input" />
  </div>
);

// Stat Card - Apple Style
interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: { value: number; label: string };
  color?: 'primary' | 'success' | 'warning' | 'danger';
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, color = 'primary' }) => {
  const colorMap = {
    primary: 'bg-blue-50 text-blue-500',
    success: 'bg-green-50 text-green-500',
    warning: 'bg-orange-50 text-orange-500',
    danger: 'bg-red-50 text-red-500',
  };

  return (
    <div className="card stat-card card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{title}</p>
          <p className="stat-value">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend.value >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
            </p>
          )}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${colorMap[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

// Confirm Dialog - Apple Style
interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

const confirmVariantMap = {
  danger: 'danger' as const,
  warning: 'primary' as const,
  primary: 'primary' as const,
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ isOpen, onClose, onConfirm, title, message, confirmText = '确认', cancelText = '取消', variant = 'danger' }) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-gray-600 leading-relaxed mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>{cancelText}</Button>
        <Button variant={confirmVariantMap[variant]} onClick={onConfirm}>{confirmText}</Button>
      </div>
    </Modal>
  );
};