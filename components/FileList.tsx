'use client';

import { Download, Trash2, File, Calendar, HardDrive, Eye } from 'lucide-react';

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
}

interface FileListProps {
  files: FileItem[];
  onDelete: (fileName: string) => void;
  onDownload: (fileName: string) => void;
  onPreview: (fileName: string) => void;
}

export default function FileList({ files, onDelete, onDownload, onPreview }: FileListProps) {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('zh-CN');
  };

  const canPreview = (fileName: string) => {
    const ext = fileName.toLowerCase();
    return ext.endsWith('.txt') || ext.endsWith('.md') || ext.endsWith('.markdown');
  };

  if (files.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg shadow">
        <File className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">暂无文件</h3>
        <p className="mt-1 text-sm text-gray-500">开始上传您的第一个文件</p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                文件名
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                大小
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                修改时间
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {files.map((file) => (
              <tr key={file.name} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <File className="h-5 w-5 text-gray-400 mr-3" />
                    <div className="text-sm font-medium text-gray-900">{file.name}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-500">
                    <HardDrive className="h-4 w-4 mr-2" />
                    {formatFileSize(file.size)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatDate(file.lastModified)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {canPreview(file.name) && (
                    <button
                      onClick={() => onPreview(file.name)}
                      className="text-green-600 hover:text-green-900 mr-4 inline-flex items-center"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      预览
                    </button>
                  )}
                  <button
                    onClick={() => onDownload(file.name)}
                    className="text-indigo-600 hover:text-indigo-900 mr-4 inline-flex items-center"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    下载
                  </button>
                  <button
                    onClick={() => onDelete(file.name)}
                    className="text-red-600 hover:text-red-900 inline-flex items-center"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
