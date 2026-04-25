'use client';

import { useEffect } from 'react';
import { X, FileText, Video, Image as ImageIcon, ExternalLink } from 'lucide-react';

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'image' | 'document' | 'video';
  url: string;
}

export default function AssetModal({ isOpen, onClose, type, url }: AssetModalProps) {
  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filename = url.split('/').pop() || 'Unknown';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-surface border border-custom rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-surface2 border-b border-custom">
          <div className="flex items-center gap-3">
            {type === 'image' && <ImageIcon className="w-5 h-5 text-cyan" />}
            {type === 'document' && <FileText className="w-5 h-5 text-cyan" />}
            {type === 'video' && <Video className="w-5 h-5 text-cyan" />}
            <span className="font-medium text-sm truncate max-w-md">{filename}</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-surface transition-colors text-muted hover:text-foreground"
              title="Open in new tab"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-surface transition-colors text-muted hover:text-foreground"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-auto max-h-[calc(90vh-80px)] flex items-center justify-center bg-black/50">
          {type === 'image' && (
            <img 
              src={url} 
              alt={filename}
              className="max-w-full max-h-[70vh] object-contain rounded-lg"
            />
          )}
          
          {type === 'video' && (
            <video 
              src={url}
              controls
              className="max-w-full max-h-[70vh] rounded-lg"
              autoPlay
            />
          )}
          
          {type === 'document' && (
            <div className="text-center space-y-4">
              <FileText className="w-24 h-24 text-cyan mx-auto" />
              <p className="text-lg font-medium">{filename}</p>
              <p className="text-muted text-sm">Preview not available for this document type</p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan text-[#0A0A0F] font-bold rounded-xl hover:bg-cyan/90 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Open Document
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
