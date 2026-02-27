'use client';

import { memo, useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Edit2, Check, X } from 'lucide-react';

function CustomNode({ data, id }: NodeProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data.label);

  const handleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    if (label.trim()) {
      data.onLabelChange?.(id, label.trim());
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setLabel(data.label);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const isRoot = data.isRoot;

  return (
    <div
      className={`px-4 py-3 rounded-xl shadow-lg border-2 transition-all ${
        isRoot
          ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-transparent min-w-[150px]'
          : 'bg-white text-gray-800 border-gray-300 hover:border-indigo-400 min-w-[120px]'
      }`}
      onDoubleClick={handleDoubleClick}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 !bg-indigo-500"
        isConnectable={true}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-indigo-500"
        isConnectable={true}
      />
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-indigo-500"
        isConnectable={true}
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-indigo-500"
        isConnectable={true}
      />

      {isEditing ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={handleKeyDown}
            className={`px-2 py-1 rounded border-2 border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isRoot ? 'bg-white text-gray-900' : 'bg-white text-gray-900'
            }`}
            autoFocus
            onBlur={handleSave}
          />
          <button
            onClick={handleSave}
            className="p-1 hover:bg-green-100 rounded transition-colors"
            title="保存"
          >
            <Check className="h-4 w-4 text-green-600" />
          </button>
          <button
            onClick={handleCancel}
            className="p-1 hover:bg-red-100 rounded transition-colors"
            title="取消"
          >
            <X className="h-4 w-4 text-red-600" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 group">
          <div className={`font-medium ${isRoot ? 'text-lg' : 'text-sm'}`}>
            {data.label}
          </div>
          <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity" />
        </div>
      )}
    </div>
  );
}

export default memo(CustomNode);
