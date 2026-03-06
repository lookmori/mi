'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface VideoPreviewProps {
  fileName: string;
  onClose: () => void;
}

export default function VideoPreview({ fileName, onClose }: VideoPreviewProps) {
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchVideo();
  }, [fileName]);

  const fetchVideo = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/download?name=${encodeURIComponent(fileName)}`);
      
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
      } else {
        setError('加载视频失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900 truncate flex-1">
            {fileName}
          </h3>
          <button
            onClick={onClose}
            className="ml-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-black flex items-center justify-center">
          {loading && (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
              <p className="mt-4 text-white">加载中...</p>
            </div>
          )}

          {error && (
            <div className="text-center">
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {!loading && !error && videoUrl && (
            <video
              src={videoUrl}
              controls
              autoPlay
              className="max-w-full max-h-full"
              style={{ maxHeight: 'calc(90vh - 120px)' }}
            >
              您的浏览器不支持视频播放
            </video>
          )}
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
