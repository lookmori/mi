'use client';

import { useState, useMemo } from 'react';
import { Search, File, Trash2, FolderOpen, Plus } from 'lucide-react';

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
}

interface FileListSidebarProps {
  files: FileItem[];
  selectedFile: string | null;
  onSelectFile: (fileName: string) => void;
  onDeleteFile: (fileName: string) => void;
  onNewFile: () => void;
  title: string;
}

export default function FileListSidebar({
  files,
  selectedFile,
  onSelectFile,
  onDeleteFile,
  onNewFile,
  title,
}: FileListSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFiles = useMemo(() => {
    if (!searchQuery) return files;
    return files.filter(file =>
      file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [files, searchQuery]);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 10) / 10 + ' ' + sizes[i];
  };

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onNewFile}
            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
            title="新建"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索文件..."
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredFiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
            <FolderOpen className="h-12 w-12 mb-2" />
            <p className="text-sm">
              {searchQuery ? '未找到匹配的文件' : '暂无文件'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredFiles.map((file) => (
              <div
                key={file.name}
                className={`group p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                  selectedFile === file.name ? 'bg-indigo-50 border-l-4 border-indigo-600' : ''
                }`}
                onClick={() => onSelectFile(file.name)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start flex-1 min-w-0">
                    <File className="h-4 w-4 text-gray-400 mt-0.5 mr-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <div className="flex items-center text-xs text-gray-500 mt-1">
                        <span>{formatSize(file.size)}</span>
                        <span className="mx-1">•</span>
                        <span>{formatDate(file.lastModified)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.name);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-red-600 hover:bg-red-50 rounded transition-all ml-2"
                    title="删除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-gray-200 bg-gray-50">
        <p className="text-xs text-gray-600">
          共 {filteredFiles.length} 个文件
          {searchQuery && ` (从 ${files.length} 个中筛选)`}
        </p>
      </div>
    </div>
  );
}
