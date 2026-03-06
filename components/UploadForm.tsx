'use client';

import { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';

interface UploadFormProps {
  onUploadSuccess: () => void;
}

interface FileWithProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB per chunk
const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB max
const DIRECT_UPLOAD_THRESHOLD = 10 * 1024 * 1024; // 10MB以下使用简单上传

export default function UploadForm({ onUploadSuccess }: UploadFormProps) {
  const [files, setFiles] = useState<FileWithProgress[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showUploadConfirm, setShowUploadConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        progress: 0,
        status: 'pending' as const,
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        progress: 0,
        status: 'pending' as const,
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const uploadFileDirectly = async (fileWithProgress: FileWithProgress, index: number) => {
    const { file } = fileWithProgress;
    
    if (file.size > MAX_FILE_SIZE) {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'error', error: '文件超过500MB限制' } : f
      ));
      return false;
    }

    try {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'uploading', progress: 0 } : f
      ));

      // 小文件使用简单上传
      if (file.size <= DIRECT_UPLOAD_THRESHOLD) {
        return await uploadSmallFile(file, index);
      }

      // 大文件使用分片上传
      return await uploadLargeFile(file, index);
    } catch (error: any) {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'error', error: error.message } : f
      ));
      return false;
    }
  };

  const uploadSmallFile = async (file: File, index: number) => {
    // 获取预签名URL
    const presignedRes = await fetch('/api/upload/presigned', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        fileName: file.name,
        fileSize: file.size 
      }),
    });

    if (!presignedRes.ok) {
      const data = await presignedRes.json();
      throw new Error(data.error || '获取上传链接失败');
    }

    const { uploadUrl } = await presignedRes.json();

    // 使用XMLHttpRequest上传以跟踪进度
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setFiles(prev => prev.map((f, i) => 
            i === index ? { ...f, progress } : f
          ));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          resolve();
        } else {
          reject(new Error(`上传失败: ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('网络错误'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('上传已取消'));
      });

      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.send(file);
    });

    setFiles(prev => prev.map((f, i) => 
      i === index ? { ...f, progress: 100, status: 'success' } : f
    ));
    return true;
  };

  const uploadLargeFile = async (file: File, index: number) => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    let uploadedChunks = 0;

    try {
      // 上传每个分片
      for (let partNumber = 1; partNumber <= totalChunks; partNumber++) {
        const start = (partNumber - 1) * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        // 获取分片上传URL
        const urlRes = await fetch('/api/upload/multipart/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            fileName: file.name,
            partNumber,
            totalParts: totalChunks
          }),
        });

        if (!urlRes.ok) {
          throw new Error('获取分片上传链接失败');
        }

        const { uploadUrl } = await urlRes.json();

        // 上传分片
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();

          xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
              resolve();
            } else {
              reject(new Error(`上传分片失败: ${xhr.status}`));
            }
          });

          xhr.addEventListener('error', () => {
            reject(new Error('网络错误'));
          });

          xhr.open('PUT', uploadUrl);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');
          xhr.send(chunk);
        });

        uploadedChunks++;

        // 更新进度
        const progress = Math.round((uploadedChunks / totalChunks) * 100);
        setFiles(prev => prev.map((f, i) => 
          i === index ? { ...f, progress } : f
        ));
      }

      // 完成分片上传
      const completeRes = await fetch('/api/upload/multipart/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          fileName: file.name,
          totalParts: totalChunks
        }),
      });

      if (!completeRes.ok) {
        throw new Error('完成上传失败');
      }

      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, progress: 100, status: 'success' } : f
      ));
      return true;
    } catch (error: any) {
      // 上传失败，删除所有临时文件
      try {
        await fetch('/api/upload/multipart/abort', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            fileName: file.name,
            totalParts: totalChunks
          }),
        });
      } catch (abortError) {
        console.error('清理临时文件失败:', abortError);
      }

      throw error;
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      return;
    }

    // 如果文件数量较多，显示确认对话框
    if (files.length > 5) {
      setShowUploadConfirm(true);
      return;
    }

    await startUpload();
  };

  const startUpload = async () => {
    setShowUploadConfirm(false);
    setUploading(true);

    // 并发上传所有文件，每个文件独立处理
    const uploadPromises = files.map(async (fileWithProgress, index) => {
      if (fileWithProgress.status !== 'pending') {
        return;
      }

      try {
        const success = await uploadFileDirectly(fileWithProgress, index);
        
        // 如果上传成功，立即刷新文件列表并移除该文件
        if (success) {
          onUploadSuccess();
          
          // 短暂延迟后移除成功的文件
          await new Promise(resolve => setTimeout(resolve, 500));
          setFiles(prev => prev.filter((f) => f.file !== fileWithProgress.file));
        }
      } catch (error) {
        // 错误已在uploadFileDirectly中处理
        console.error('文件上传失败:', fileWithProgress.file.name, error);
      }
    });

    // 等待所有上传完成
    await Promise.allSettled(uploadPromises);

    setUploading(false);
    
    // 清空输入框
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <h2 className="text-lg font-semibold text-gray-900 mb-3">上传文件</h2>
      
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              选择文件
            </label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              disabled={uploading}
              className="block w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              选择文件夹
            </label>
            <input
              type="file"
              {...({ webkitdirectory: '', directory: '' } as any)}
              multiple
              onChange={handleFolderChange}
              disabled={uploading}
              className="block w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-700">
                已选择 {files.length} 个文件
              </span>
              {!uploading && (
                <button
                  onClick={clearAll}
                  className="text-xs text-red-600 hover:text-red-700"
                >
                  清空全部
                </button>
              )}
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {files.map((fileWithProgress, index) => (
                <div
                  key={index}
                  className="bg-gray-50 p-2 rounded space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      {fileWithProgress.status === 'success' && (
                        <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                      )}
                      {fileWithProgress.status === 'error' && (
                        <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-700 truncate">
                          {fileWithProgress.file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(fileWithProgress.file.size)}
                        </p>
                      </div>
                    </div>
                    {!uploading && fileWithProgress.status !== 'uploading' && (
                      <button
                        onClick={() => removeFile(index)}
                        className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {fileWithProgress.status === 'uploading' && (
                    <div className="space-y-0.5">
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${fileWithProgress.progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 text-right">
                        {fileWithProgress.progress}%
                      </p>
                    </div>
                  )}

                  {fileWithProgress.status === 'error' && fileWithProgress.error && (
                    <p className="text-xs text-red-600">
                      {fileWithProgress.error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={files.length === 0 || uploading || files.every(f => f.status === 'success')}
          className="w-full flex items-center justify-center px-3 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Upload className="h-4 w-4 mr-2" />
          {uploading ? '上传中...' : '开始上传'}
        </button>
      </div>

      {showUploadConfirm && (
        <ConfirmDialog
          title="确认上传"
          message={`是否将 ${files.length} 个文件上传到此站点？这将从"信息素养作品汇总"上传所有文件。请仅在信任该网站时才执行此操作。`}
          confirmText="上传"
          cancelText="取消"
          type="warning"
          onConfirm={startUpload}
          onCancel={() => setShowUploadConfirm(false)}
        />
      )}
    </div>
  );
}
