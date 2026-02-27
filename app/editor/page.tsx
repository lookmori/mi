'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import FileListSidebar from '@/components/FileListSidebar';
import ConfirmDialog from '@/components/ConfirmDialog';
import InputDialog from '@/components/InputDialog';
import AlertDialog from '@/components/AlertDialog';
import { Home, LogOut, Eye, Code as CodeIcon, Save, Maximize, X, Edit3 } from 'lucide-react';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
}

export default function EditorPage() {
  const router = useRouter();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [currentFileName, setCurrentFileName] = useState<string>('未命名.md');
  const [content, setContent] = useState(`# 欢迎使用 Markdown 编辑器

## 功能特性

- 支持 **粗体** 和 *斜体*
- 支持代码高亮
- 支持表格
- 支持任务列表

## 代码示例

\`\`\`javascript
function hello() {
  console.log("Hello, World!");
}
\`\`\`

## 表格示例

| 功能 | 状态 |
|------|------|
| 编辑 | ✅ |
| 预览 | ✅ |
| 保存 | ✅ |

## 任务列表

- [x] 创建编辑器
- [x] 添加预览功能
- [ ] 添加更多功能
`);
  const [showPreview, setShowPreview] = useState(true);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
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

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/markdown');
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
    setContent('# 新文档\n\n开始编写...');
    setCurrentFileName('未命名.md');
    setSelectedFile(null);
  };

  const handleSelectFile = async (fileName: string) => {
    try {
      const res = await fetch(`/api/markdown?name=${encodeURIComponent(fileName)}`, {
        method: 'PUT',
      });
      const data = await res.json();
      if (res.ok) {
        setContent(data.content);
        setCurrentFileName(fileName);
        setSelectedFile(fileName);
      } else {
        setAlertDialog({
          show: true,
          title: '加载失败',
          message: '无法加载文件，请重试',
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
      const res = await fetch(`/api/markdown?name=${encodeURIComponent(fileName)}`, {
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
          message: '无法删除文件，请重试',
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

    if (!fileName.endsWith('.md')) {
      setAlertDialog({
        show: true,
        title: '文件名错误',
        message: '文件名必须以 .md 结尾',
        type: 'error',
      });
      return;
    }

    try {
      const res = await fetch('/api/markdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, content }),
      });

      if (res.ok) {
        setCurrentFileName(fileName);
        setSelectedFile(fileName);
        fetchFiles();
        setAlertDialog({
          show: true,
          title: '保存成功',
          message: `文件 "${fileName}" 已保存`,
          type: 'success',
        });
      } else {
        setAlertDialog({
          show: true,
          title: '保存失败',
          message: '无法保存文件，请重试',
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

    if (!editingFileName.endsWith('.md')) {
      setAlertDialog({
        show: true,
        title: '文件名错误',
        message: '文件名必须以 .md 结尾',
        type: 'error',
      });
      setEditingFileName(currentFileName);
      setIsEditingFileName(false);
      return;
    }

    // 如果没有选中文件，说明是新文件，直接更新文件名
    if (!selectedFile) {
      setCurrentFileName(editingFileName);
      setIsEditingFileName(false);
      return;
    }

    try {
      // 先保存到新文件名
      const saveRes = await fetch('/api/markdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: editingFileName, content }),
      });

      if (!saveRes.ok) {
        setAlertDialog({
          show: true,
          title: '重命名失败',
          message: '无法重命名文件，请重试',
          type: 'error',
        });
        setIsEditingFileName(false);
        return;
      }

      // 删除旧文件
      const deleteRes = await fetch(`/api/markdown?name=${encodeURIComponent(selectedFile)}`, {
        method: 'DELETE',
      });

      if (deleteRes.ok) {
        setCurrentFileName(editingFileName);
        setSelectedFile(editingFileName);
        fetchFiles();
      } else {
        setAlertDialog({
          show: true,
          title: '警告',
          message: '新文件已创建，但删除旧文件失败',
          type: 'warning',
        });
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
              <h1 className="text-xl font-bold text-gray-900">Markdown 编辑器</h1>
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
                onClick={() => setShowPreview(!showPreview)}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                {showPreview ? (
                  <>
                    <CodeIcon className="h-4 w-4 mr-2" />
                    仅编辑
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-2" />
                    显示预览
                  </>
                )}
              </button>
              {showPreview && (
                <button
                  onClick={() => setFullscreenPreview(true)}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  title="全屏预览"
                >
                  <Maximize className="h-4 w-4 mr-2" />
                  全屏预览
                </button>
              )}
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

      <div className="flex-1 flex overflow-hidden">
        <FileListSidebar
          files={files}
          selectedFile={selectedFile}
          onSelectFile={handleSelectFile}
          onDeleteFile={handleDeleteFile}
          onNewFile={handleNewFile}
          title="Markdown 文件"
        />

        <div className={`${showPreview ? 'w-1/2' : 'w-full'} border-r border-gray-200`}>
          <MonacoEditor
            height="100%"
            defaultLanguage="markdown"
            value={content}
            onChange={(value) => setContent(value || '')}
            theme="vs-light"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: 'on',
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>

        {showPreview && (
          <div className="w-1/2 overflow-auto bg-white p-8">
            <div className="prose prose-slate max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>

      {fullscreenPreview && (
        <div className="fixed inset-0 bg-white z-50 flex flex-col">
          <div className="bg-gray-900 text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Eye className="h-5 w-5" />
              <h2 className="text-lg font-semibold">预览模式</h2>
              <span className="text-sm text-gray-400">- {currentFileName}</span>
            </div>
            <button
              onClick={() => setFullscreenPreview(false)}
              className="inline-flex items-center px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 mr-2" />
              退出全屏
            </button>
          </div>
          <div className="flex-1 overflow-auto bg-white">
            <div className="max-w-4xl mx-auto px-8 py-12">
              <div className="prose prose-slate prose-lg max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSaveDialog && (
        <InputDialog
          title="保存文件"
          message="请输入文件名（需包含 .md 后缀）"
          defaultValue={currentFileName}
          placeholder="例如：文档.md"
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
