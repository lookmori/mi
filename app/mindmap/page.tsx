'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import MindElixir from 'mind-elixir';
import './mindmap.css';
import FileListSidebar from '@/components/FileListSidebar';
import ConfirmDialog from '@/components/ConfirmDialog';
import InputDialog from '@/components/InputDialog';
import AlertDialog from '@/components/AlertDialog';
import { Home, LogOut, Save, Edit3 } from 'lucide-react';

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
}

const defaultData = {
  nodeData: {
    id: 'root',
    topic: '中心主题',
    root: true,
    children: [],
  },
};

export default function MindMapPage() {
  const router = useRouter();
  const mindRef = useRef<HTMLDivElement>(null);
  const mindInstanceRef = useRef<any>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [currentFileName, setCurrentFileName] = useState<string>('未命名思维导图.json');
  const [isEditingFileName, setIsEditingFileName] = useState(false);
  const [editingFileName, setEditingFileName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [alertDialog, setAlertDialog] = useState<{ show: boolean; title: string; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    show: false,
    title: '',
    message: '',
    type: 'info',
  });
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; fileName: string }>({
    show: false,
    fileName: '',
  });

  useEffect(() => {
    fetchFiles();
  }, []);

  useEffect(() => {
    if (mindRef.current && !mindInstanceRef.current) {
      const options = {
        el: mindRef.current,
        direction: MindElixir.RIGHT,
        data: defaultData,
        draggable: true,
        contextMenu: true,
        toolBar: true,
        nodeMenu: true,
        keypress: true,
        overflowHidden: false,
        mainLinkStyle: 2,
        subLinkStyle: 2,
        theme: {
          name: 'custom',
          palette: ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b'],
          cssVar: {
            '--main-color': '#667eea',
            '--main-bgcolor': '#ffffff',
            '--color': '#333333',
            '--bgcolor': '#f9fafb',
            '--panel-color': '#ffffff',
            '--panel-bgcolor': '#f3f4f6',
          },
        },
      } as any;

      const mind = new MindElixir(options);
      mind.init(defaultData);
      mindInstanceRef.current = mind;

      // 添加快捷键提示
      console.log('快捷键：');
      console.log('Tab - 添加子主题');
      console.log('Enter - 添加兄弟主题');
      console.log('F2 - 编辑主题');
      console.log('Delete - 删除主题');
    }

    return () => {
      // 清理
    };
  }, []);

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/mindmap');
      const data = await res.json();
      if (res.ok) {
        setFiles(data.files);
      }
    } catch (error) {
      console.error('获取文件列表失败:', error);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    router.push('/login');
  };

  const handleNewFile = () => {
    if (mindInstanceRef.current) {
      mindInstanceRef.current.init(defaultData);
    }
    setCurrentFileName('未命名思维导图.json');
    setSelectedFile(null);
  };

  const handleSelectFile = async (fileName: string) => {
    try {
      const res = await fetch(`/api/mindmap?name=${encodeURIComponent(fileName)}`, {
        method: 'PUT',
      });
      const data = await res.json();
      if (res.ok) {
        if (mindInstanceRef.current) {
          mindInstanceRef.current.init(data.content);
        }
        setCurrentFileName(fileName);
        setSelectedFile(fileName);
      } else {
        setAlertDialog({
          show: true,
          title: '加载失败',
          message: '无法加载思维导图，请重试',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertDialog({
        show: true,
        title: '加载失败',
        message: '网络错误，请检查连接后重试',
        type: 'error',
      });
    }
  };

  const handleDeleteFile = (fileName: string) => {
    setDeleteConfirm({ show: true, fileName });
  };

  const confirmDelete = async () => {
    const fileName = deleteConfirm.fileName;
    setDeleteConfirm({ show: false, fileName: '' });

    try {
      const res = await fetch(`/api/mindmap?name=${encodeURIComponent(fileName)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchFiles();
        if (selectedFile === fileName) {
          handleNewFile();
        }
      } else {
        setAlertDialog({
          show: true,
          title: '删除失败',
          message: '无法删除思维导图，请重试',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertDialog({
        show: true,
        title: '删除失败',
        message: '网络错误，请检查连接后重试',
        type: 'error',
      });
    }
  };

  const handleSave = () => {
    setShowSaveDialog(true);
  };

  const confirmSave = async (fileName: string) => {
    setShowSaveDialog(false);

    if (!mindInstanceRef.current) return;

    try {
      const mindMapData = mindInstanceRef.current.getData();
      const res = await fetch('/api/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, content: mindMapData }),
      });

      if (res.ok) {
        setCurrentFileName(fileName);
        setSelectedFile(fileName);
        fetchFiles();
        setAlertDialog({
          show: true,
          title: '保存成功',
          message: `思维导图 "${fileName}" 已保存`,
          type: 'success',
        });
      } else {
        setAlertDialog({
          show: true,
          title: '保存失败',
          message: '无法保存思维导图，请重试',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertDialog({
        show: true,
        title: '保存失败',
        message: '网络错误，请检查连接后重试',
        type: 'error',
      });
    }
  };

  const handleRename = () => {
    setIsEditingFileName(true);
    setEditingFileName(currentFileName);
  };

  const saveRename = async () => {
    if (!editingFileName || editingFileName === currentFileName) {
      setIsEditingFileName(false);
      return;
    }

    if (!selectedFile) {
      setCurrentFileName(editingFileName);
      setIsEditingFileName(false);
      return;
    }

    if (!mindInstanceRef.current) {
      setIsEditingFileName(false);
      return;
    }

    try {
      const mindMapData = mindInstanceRef.current.getData();
      const saveRes = await fetch('/api/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: editingFileName, content: mindMapData }),
      });

      if (!saveRes.ok) {
        setAlertDialog({
          show: true,
          title: '重命名失败',
          message: '无法重命名思维导图，请重试',
          type: 'error',
        });
        setIsEditingFileName(false);
        return;
      }

      const deleteRes = await fetch(`/api/mindmap?name=${encodeURIComponent(selectedFile)}`, {
        method: 'DELETE',
      });

      if (deleteRes.ok) {
        setCurrentFileName(editingFileName);
        setSelectedFile(editingFileName);
        fetchFiles();
      }
    } catch (error) {
      setAlertDialog({
        show: true,
        title: '重命名失败',
        message: '网络错误，请检查连接后重试',
        type: 'error',
      });
    } finally {
      setIsEditingFileName(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-sm">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <Home className="h-5 w-5 mr-2" />
                返回首页
              </button>
              <div className="h-6 w-px bg-gray-300"></div>
              <h1 className="text-xl font-bold text-gray-900">思维导图</h1>
              <div className="flex items-center">
                <span className="text-sm text-gray-500 mr-1">-</span>
                {isEditingFileName ? (
                  <input
                    type="text"
                    value={editingFileName}
                    onChange={(e) => setEditingFileName(e.target.value)}
                    onBlur={saveRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveRename();
                      } else if (e.key === 'Escape') {
                        setIsEditingFileName(false);
                      }
                    }}
                    className="text-sm px-2 py-1 border border-indigo-500 rounded text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                  />
                ) : (
                  <button
                    onClick={handleRename}
                    className="group flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors px-2 py-1 rounded hover:bg-gray-100"
                    title="点击重命名"
                  >
                    <span>{currentFileName}</span>
                    <Edit3 className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleSave}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Save className="h-4 w-4 mr-2" />
                保存
              </button>
              <button
                onClick={handleLogout}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                <LogOut className="h-4 w-4 mr-2" />
                退出登录
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        <FileListSidebar
          files={files}
          selectedFile={selectedFile}
          onSelectFile={handleSelectFile}
          onDeleteFile={handleDeleteFile}
          onNewFile={handleNewFile}
          title="思维导图列表"
        />

        <div className="flex-1 relative bg-white overflow-hidden">
          <div 
            ref={mindRef} 
            className="w-full h-full"
            style={{
              position: 'relative',
              overflow: 'hidden',
            }}
          />
        </div>
      </div>

      {showSaveDialog && (
        <InputDialog
          title="保存思维导图"
          message="请输入文件名"
          defaultValue={currentFileName}
          placeholder="例如：我的思维导图.json"
          onConfirm={confirmSave}
          onCancel={() => setShowSaveDialog(false)}
        />
      )}

      {alertDialog.show && (
        <AlertDialog
          title={alertDialog.title}
          message={alertDialog.message}
          type={alertDialog.type}
          onClose={() => setAlertDialog({ ...alertDialog, show: false })}
        />
      )}

      {deleteConfirm.show && (
        <ConfirmDialog
          title="确认删除"
          message={`确定要删除 "${deleteConfirm.fileName}" 吗？此操作无法撤销。`}
          confirmText="删除"
          cancelText="取消"
          type="danger"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ show: false, fileName: '' })}
        />
      )}
    </div>
  );
}
