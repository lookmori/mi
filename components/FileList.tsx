'use client';

import { Download, Trash2, File, Calendar, HardDrive, Eye, Folder, FileText, Image as ImageIcon, Film, Music, Archive } from 'lucide-react';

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
  onVideoPreview?: (fileName: string) => void;
}

export default function FileList({ files, onDelete, onDownload, onPreview, onVideoPreview }: FileListProps) {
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

  const getFileType = (fileName: string) => {
    const ext = fileName.toLowerCase().split('.').pop() || '';
    
    // 视频文件
    if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm', 'm4v'].includes(ext)) {
      return 'video';
    }
    // 图片文件
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico'].includes(ext)) {
      return 'image';
    }
    // 音频文件
    if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'].includes(ext)) {
      return 'audio';
    }
    // 文档文件
    if (['txt', 'md', 'markdown', 'doc', 'docx', 'pdf', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext)) {
      return 'document';
    }
    // 压缩文件
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) {
      return 'archive';
    }
    
    return 'other';
  };

  const getFileIcon = (fileName: string) => {
    const type = getFileType(fileName);
    const className = "h-5 w-5 mr-3";
    
    switch (type) {
      case 'video':
        return <Film className={`${className} text-purple-500`} />;
      case 'image':
        return <ImageIcon className={`${className} text-blue-500`} />;
      case 'audio':
        return <Music className={`${className} text-pink-500`} />;
      case 'document':
        return <FileText className={`${className} text-green-500`} />;
      case 'archive':
        return <Archive className={`${className} text-orange-500`} />;
      default:
        return <File className={`${className} text-gray-400`} />;
    }
  };

  const canPreview = (fileName: string) => {
    const ext = fileName.toLowerCase();
    return ext.endsWith('.txt') || ext.endsWith('.md') || ext.endsWith('.markdown');
  };

  const canVideoPreview = (fileName: string) => {
    return getFileType(fileName) === 'video';
  };

  const getFolder = (fileName: string) => {
    const parts = fileName.split('/');
    return parts.length > 1 ? parts[0] : '';
  };

  // 按文件夹分组
  const groupedFiles = files.reduce((acc, file) => {
    const folder = getFolder(file.name);
    const key = folder || '根目录';
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(file);
    return acc;
  }, {} as Record<string, FileItem[]>);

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
    <div className="space-y-4">
      {Object.entries(groupedFiles).map(([folderName, folderFiles]) => (
        <div key={folderName} className="bg-white shadow-md rounded-lg overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-6 py-3 border-b border-gray-200">
            <div className="flex items-center">
              <Folder className="h-5 w-5 text-indigo-600 mr-2" />
              <h3 className="text-sm font-semibold text-gray-900">{folderName}</h3>
              <span className="ml-2 text-xs text-gray-500">({folderFiles.length} 个文件)</span>
            </div>
          </div>
          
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
                {folderFiles.map((file) => (
                  <tr key={file.name} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getFileIcon(file.name)}
                        <div className="text-sm font-medium text-gray-900">
                          {file.name.split('/').pop()}
                        </div>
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
                      {canVideoPreview(file.name) && onVideoPreview && (
                        <button
                          onClick={() => onVideoPreview(file.name)}
                          className="text-purple-600 hover:text-purple-900 mr-4 inline-flex items-center"
                        >
                          <Film className="h-4 w-4 mr-1" />
                          播放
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
      ))}
    </div>
  );
}
