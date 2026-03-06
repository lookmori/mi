'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import FileList from '@/components/FileList';
import UploadForm from '@/components/UploadForm';
import FilePreview from '@/components/FilePreview';
import VideoPreview from '@/components/VideoPreview';
import ConfirmDialog from '@/components/ConfirmDialog';
import { LogOut, RefreshCw, Cloud, Search, ChevronLeft, ChevronRight, Home } from 'lucide-react';

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
}

const ITEMS_PER_PAGE = 10;

export default function FilesPage() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [previewFile, setPreviewFile] = useState<string | null>(null);
  const [videoPreviewFile, setVideoPreviewFile] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; fileName: string }>({
    show: false,
    fileName: '',
  });
  const router = useRouter();

  const filteredFiles = useMemo(() => {
    if (!searchQuery) return files;
    return files.filter(file => 
      file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [files, searchQuery]);

  const totalPages = Math.ceil(filteredFiles.length / ITEMS_PER_PAGE);
  const paginatedFiles = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredFiles.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredFiles, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/files');
      const data = await res.json();
      
      if (res.ok) {
        setFiles(data.files);
      }
    } catch (error) {
      console.error('获取文件列表失败:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchFiles();
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    router.push('/login');
  };

  const handleDelete = (fileName: string) => {
    setDeleteConfirm({ show: true, fileName });
  };

  const handleBatchDelete = (fileNames: string[]) => {
    setDeleteConfirm({ show: true, fileName: fileNames.join('|||') });
  };

  const confirmDelete = async () => {
    const fileName = deleteConfirm.fileName;
    setDeleteConfirm({ show: false, fileName: '' });

    // 检查是否是批量删除
    if (fileName.includes('|||')) {
      const fileNames = fileName.split('|||');
      let successCount = 0;
      let failCount = 0;

      for (const name of fileNames) {
        try {
          const res = await fetch(`/api/files?name=${encodeURIComponent(name)}`, {
            method: 'DELETE',
          });

          if (res.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (error) {
          failCount++;
        }
      }

      if (successCount > 0) {
        fetchFiles();
      }

      if (failCount > 0) {
        alert(`删除完成：成功 ${successCount} 个，失败 ${failCount} 个`);
      }
    } else {
      // 单个删除
      try {
        const res = await fetch(`/api/files?name=${encodeURIComponent(fileName)}`, {
          method: 'DELETE',
        });

        if (res.ok) {
          fetchFiles();
        } else {
          alert('删除失败');
        }
      } catch (error) {
        alert('网络错误');
      }
    }
  };

  const handleBatchDownload = async (fileNames: string[]) => {
    for (const fileName of fileNames) {
      try {
        const res = await fetch(`/api/download?name=${encodeURIComponent(fileName)}`);
        
        if (res.ok) {
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName.split('/').pop() || fileName;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          
          // 短暂延迟避免浏览器阻止多个下载
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      } catch (error) {
        console.error(`下载 ${fileName} 失败:`, error);
      }
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm({ show: false, fileName: '' });
  };

  const handleDownload = async (fileName: string) => {
    try {
      const res = await fetch(`/api/download?name=${encodeURIComponent(fileName)}`);
      
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('下载失败');
      }
    } catch (error) {
      alert('网络错误');
    }
  };

  const handlePreview = (fileName: string) => {
    setPreviewFile(fileName);
  };

  const handleVideoPreview = (fileName: string) => {
    setVideoPreviewFile(fileName);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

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
              <div className="flex items-center">
                <Cloud className="h-8 w-8 text-indigo-600 mr-3" />
                <h1 className="text-xl font-bold text-gray-900">文件管理</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                刷新
              </button>
              <button
                onClick={handleLogout}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <LogOut className="h-4 w-4 mr-2" />
                退出登录
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* 上传区域 */}
        <div className="mb-6">
          <UploadForm onUploadSuccess={fetchFiles} />
        </div>

        {/* 文件列表区域 */}
        <div className="flex-1">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">文件列表</h2>
              <p className="text-sm text-gray-600 mt-1">
                共 {filteredFiles.length} 个文件
                {searchQuery && ` (从 ${files.length} 个文件中筛选)`}
              </p>
            </div>
          </div>

          <div className="mb-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索文件名..."
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          <FileList
            files={paginatedFiles}
            onDelete={handleDelete}
            onDownload={handleDownload}
            onPreview={handlePreview}
            onVideoPreview={handleVideoPreview}
            onBatchDelete={handleBatchDelete}
            onBatchDownload={handleBatchDownload}
          />

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between bg-white px-4 py-3 rounded-lg shadow">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  上一页
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一页
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    显示第 <span className="font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> 到{' '}
                    <span className="font-medium">
                      {Math.min(currentPage * ITEMS_PER_PAGE, filteredFiles.length)}
                    </span>{' '}
                    条，共 <span className="font-medium">{filteredFiles.length}</span> 条
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      let page;
                      if (totalPages <= 7) {
                        page = i + 1;
                      } else if (currentPage <= 4) {
                        page = i + 1;
                      } else if (currentPage >= totalPages - 3) {
                        page = totalPages - 6 + i;
                      } else {
                        page = currentPage - 3 + i;
                      }
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                            page === currentPage
                              ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {previewFile && (
        <FilePreview
          fileName={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {videoPreviewFile && (
        <VideoPreview
          fileName={videoPreviewFile}
          onClose={() => setVideoPreviewFile(null)}
        />
      )}

      {deleteConfirm.show && (
        <ConfirmDialog
          title="确认删除"
          message={
            deleteConfirm.fileName.includes('|||')
              ? `确定要删除选中的 ${deleteConfirm.fileName.split('|||').length} 个文件吗？此操作无法撤销。`
              : `确定要删除 "${deleteConfirm.fileName}" 吗？此操作无法撤销。`
          }
          confirmText="删除"
          cancelText="取消"
          type="danger"
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}
    </div>
  );
}
