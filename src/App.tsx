import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Employees } from './pages/Employees';
import { Projects } from './pages/Projects';
import { Tasks } from './pages/Tasks';
import { Demands } from './pages/Demands';
import api from './services/api';

type PageId = 'dashboard' | 'employees' | 'projects' | 'tasks' | 'demands';

// 默认管理员凭据
const DEFAULT_ADMIN = {
  email: 'admin@suremanager.com',
  password: 'admin123'
};

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 自动登录
  useEffect(() => {
    const autoLogin = async () => {
      // 如果已有有效 token，跳过登录
      if (api.isAuthenticated()) {
        setIsLoading(false);
        return;
      }

      try {
        await api.login(DEFAULT_ADMIN.email, DEFAULT_ADMIN.password);
        console.log('Auto-login successful');
        setIsLoading(false);
      } catch (err) {
        console.error('Auto-login failed:', err);
        // 如果自动登录失败，尝试注册（首次使用）
        try {
          await api.register(DEFAULT_ADMIN.email, DEFAULT_ADMIN.password, '管理员');
          console.log('Auto-register successful');
          setIsLoading(false);
        } catch (regErr) {
          console.error('Auto-register failed:', regErr);
          setError('认证失败，请检查服务器连接');
          setIsLoading(false);
        }
      }
    };

    autoLogin();
  }, []);

  // 检查 API 连接（健康检查）
  useEffect(() => {
    if (isLoading) return;

    fetch(`${import.meta.env.VITE_API_URL || 'http://223.247.96.246:3001/api'}/health`)
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          setError('API 连接失败');
        }
      })
      .catch(err => {
        console.error('API error:', err);
        setError('无法连接到服务器: ' + err.message);
      });
  }, [isLoading]);

  const renderPage = () => {
    if (isLoading) {
      return (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <h2 style={{ color: '#666' }}>加载中...</h2>
        </div>
      );
    }

    if (error) {
      return (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <h2 style={{ color: '#ef4444' }}>出错了</h2>
          <p style={{ color: '#666', marginTop: '10px' }}>{error}</p>
          <p style={{ color: '#999', marginTop: '20px', fontSize: '12px' }}>
            请确保服务器已启动并配置正确的 API 地址
          </p>
        </div>
      );
    }

    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'employees':
        return <Employees />;
      case 'projects':
        return <Projects />;
      case 'tasks':
        return <Tasks />;
      case 'demands':
        return <Demands />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <>
      <Layout currentPage={currentPage} onNavigate={(page) => setCurrentPage(page as PageId)}>
        {renderPage()}
      </Layout>
    </>
  );
};

export default App;