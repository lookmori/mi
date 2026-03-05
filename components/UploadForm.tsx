'use client';

import { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react';

interface UploadFormProps {
  onUploadSuccess: () => void;
}

interface FileWithProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB per chunk (适配Serverless平台限制)
const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB max
const SMALL_FILE_THRESHOLD = 4 * 1024 * 1024; // 4MB以下直接上传

export default function UploadForm({ onUploadSuccess }: UploadFormProps) {
  const [files, setFiles] = useState<FileWithProgress[]>([]);
  const [uploading, setUploading] = useState(false);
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

  const uploadFileInChunks = async (fileWithProgress: FileWithProgress, index: number) => {
    const { file } = fileWithProgress;
    
    if (file.size > MAX_FILE_SIZE) {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'error', error: '文件超过500MB限制' } : f
      ));
      return false;
    }

    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    
    try {
      // 如果文件小于4MB，直接上传
      if (file.size <= SMALL_FILE_THRESHOLD) {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || '上传失败');
        }

        setFiles(prev => prev.map((f, i) => 
          i === index ? { ...f, progress: 100, status: 'success' } : f
        ));
        return true;
      }

      // 大文件分片上传（每片1MB）
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'uploading' } : f
      ));

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('fileName', file.name);
        formData.append('chunkIndex', chunkIndex.toString());
        formData.append('totalChunks', totalChunks.toString());

        const res = await fetch('/api/upload/chunk', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || '上传失败');
        }

        const progress = Math.round(((chunkIndex + 1) / totalChunks) * 100);
        setFiles(prev => prev.map((f, i) => 
          i === index ? { ...f, progress } : f
        ));
      }

      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'success' } : f
      ));
      return true;
    } catch (error: any) {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'error', error: error.message } : f
      ));
      return false;
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      return;
    }

    setUploading(true);

    // 并发上传所有文件
    const uploadPromises = files.map((fileWithProgress, index) => {
      if (fileWithProgress.status === 'pending') {
        return uploadFileInChunks(fileWithProgress, index);
      }
      return Promise.resolve(false);
    });

    const results = await Promise.all(uploadPromises);

    setUploading(false);
    
    // 检查是否有成功上传的文件
    const hasSuccess = results.some(result => result === true);
    if (hasSuccess) {
      // 触发刷新
      onUploadSuccess();
      
      // 延迟清空成功上传的文件，让用户看到成功状态
      setTimeout(() => {
        setFiles(prev => prev.filter(f => f.status !== 'success'));
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 1500);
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
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">上传文件</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            选择文件（支持多文件上传，大于4MB自动分片上传）
          </label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileChange}
            disabled={uploading}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                已选择 {files.length} 个文件
              </span>
              {!uploading && (
                <button
                  onClick={clearAll}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  清空全部
                </button>
              )}
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2">
              {files.map((fileWithProgress, index) => (
                <div
                  key={index}
                  className="bg-gray-50 p-3 rounded-lg space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      {fileWithProgress.status === 'success' && (
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                      )}
                      {fileWithProgress.status === 'error' && (
                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-700 truncate">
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
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>

                  {fileWithProgress.status === 'uploading' && (
                    <div className="space-y-1">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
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
          className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Upload className="h-5 w-5 mr-2" />
          {uploading ? '上传中...' : '开始上传'}
        </button>
      </div>
    </div>
  );
}
