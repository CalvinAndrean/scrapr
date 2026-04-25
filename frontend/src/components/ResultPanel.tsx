'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import AssetModal from './AssetModal';

interface Job {
  id: string;
  url: string;
  prompt: string;
  status: string;
  progress?: number;
  created_at: string;
  completed_at?: string;
  error?: string;
  result?: {
    summary?: string;
    extracted_data?: {
      analysis?: string;
      structured_data?: Record<string, any>;
      markdown_summary?: string;
      assets?: { images?: string[]; documents?: string[]; videos?: string[] };
    };
    assets?: { images?: string[]; documents?: string[]; videos?: string[] };
    metadata?: Record<string, any>;
  };
  include_images?: boolean;
  include_documents?: boolean;
  include_videos?: boolean;
  page_depth?: number;
}

interface ResultPanelProps {
  job: Job | null;
}

export default function ResultPanel({ job }: ResultPanelProps) {
  const [tab, setTab] = useState<'overview' | 'raw' | 'summary'>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'image' | 'document' | 'video'>('image');
  const [modalUrl, setModalUrl] = useState('');

  if (!job || !job.result) return null;

  const { extracted_data, metadata } = job.result;

  // Determine requested asset types (defaults for backward compatibility)
  const incImages = job.include_images ?? true;
  const incDocs = job.include_documents ?? true;
  const incVideos = job.include_videos ?? false;

  const meta = metadata || {};

  // Safely extract assets arrays from either location
  const assets = extracted_data?.assets || job.result?.assets || {};
  const imagesList = Array.isArray(assets.images) ? assets.images : [];
  const documentsList = Array.isArray(assets.documents) ? assets.documents : [];
  const videosList = Array.isArray(assets.videos) ? assets.videos : [];

  // Extract the three AI outputs
  const analysis = extracted_data?.analysis || job.result?.summary || 'No analysis available.';
  const structuredData = extracted_data?.structured_data || {};
  const markdownSummary = extracted_data?.markdown_summary || 'No summary available.';
  
  // Process markdown to ensure proper line breaks
  // Convert single newlines to markdown line breaks (double space + newline)
  const processedSummary = markdownSummary.replace(/\n/g, '  \n');

  const openModal = (type: 'image' | 'document' | 'video', url: string) => {
    setModalType(type);
    setModalUrl(url);
    setModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-[#00FF7F]'; // neon green
      case 'failed':
        return 'text-[#FF3131]'; // neon red
      case 'processing':
        return 'text-[#FFFF00]'; // neon yellow
      default:
        return 'text-muted';
    }
  };
  const statusColor = getStatusColor(job.status);

  return (
    <>
      <section className="max-w-6xl mx-auto px-4 py-8" id="result-panel">
        <div className="bg-surface border border-custom rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-surface2 border-b border-custom">
            <div className="flex items-center gap-3">
              <span className={`w-2 h-2 rounded-full animate-pulse-dot ${job.status === 'completed' ? 'bg-[#00FF7F]' : job.status === 'failed' ? 'bg-[#FF3131]' : 'bg-[#FFFF00]'}`} />
              <span className={`text-sm font-medium ${statusColor}`}>{job.status}</span>
              <span className="text-muted text-sm">•</span>
              <span className="text-sm text-muted truncate max-w-md">{job.url}</span>
            </div>
            <div className="flex gap-2">
              {(['overview', 'raw', 'summary'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    tab === t
                      ? 'bg-cyan-soft text-cyan border border-cyan/50 shadow-cyan-glow'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Body */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-custom">
            {/* Left column */}
            <div className="p-6 space-y-6">
              <h4 className="text-xs uppercase tracking-widest text-dim">Metadata</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted text-xs">Status</p>
                  <p className={`font-medium ${statusColor}`}>{job.status}</p>
                </div>
                <div>
                  <p className="text-muted text-xs">Items found</p>
                  <p className="font-medium text-cyan">{meta.items_found ?? '-'}</p>
                </div>
                <div>
                  <p className="text-muted text-xs">Response time</p>
                  <p className="font-medium text-cyan">{meta.processing_time_sec ? `${meta.processing_time_sec}s` : '-'}</p>
                </div>
                <div>
                  <p className="text-muted text-xs">Page depth</p>
                  <p className="font-medium">{meta.page_depth ?? '-'}</p>
                </div>
              </div>

              {/* Requested */}
              {(incImages || incDocs || incVideos) && (
                <div className="mt-4 pt-4 border-t border-custom">
                  <p className="text-xs uppercase tracking-widest text-dim mb-2">Requested</p>
                  <div className="flex flex-wrap gap-2">
                    {incImages && <span className="px-2 py-1 bg-cyan-soft text-cyan rounded text-xs">Images</span>}
                    {incDocs && <span className="px-2 py-1 bg-cyan-soft text-cyan rounded text-xs">Documents</span>}
                    {incVideos && <span className="px-2 py-1 bg-cyan-soft text-cyan rounded text-xs">Videos</span>}
                  </div>
                </div>
              )}

              {/* Assets */}
              {(incImages || incDocs || incVideos) && (
                <div className="mt-6">
                  <h4 className="text-xs uppercase tracking-widest text-dim mb-3">Assets</h4>
                  <div className="space-y-4">
                    {/* Images */}
                    {incImages && (
                      <div>
                        <p className="text-xs text-muted mb-2">
                          Images ({imagesList.length})
                        </p>
                        {imagesList.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {imagesList.map((img: string, idx: number) => (
                              <button
                                key={idx}
                                onClick={() => openModal('image', img)}
                                className="w-16 h-16 rounded-lg overflow-hidden border border-custom hover:border-cyan transition-colors"
                              >
                                <img src={img} alt="" className="w-full h-full object-cover" loading="lazy" />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-dim">None found</p>
                        )}
                      </div>
                    )}

                    {/* Documents */}
                    {incDocs && (
                      <div>
                        <p className="text-xs text-muted mb-2">
                          Documents ({documentsList.length})
                        </p>
                        {documentsList.length > 0 ? (
                          <div className="space-y-1">
                            {documentsList.map((doc: string, idx: number) => (
                              <button
                                key={idx}
                                onClick={() => openModal('document', doc)}
                                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-surface2 border border-custom hover:border-cyan transition-colors text-sm text-cyan text-left"
                              >
                                <span className="text-[10px] uppercase font-bold bg-cyan-soft text-cyan px-1 rounded flex-shrink-0">PDF</span>
                                <span className="truncate">{doc.split('/').pop()}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-dim">None found</p>
                        )}
                      </div>
                    )}

                    {/* Videos */}
                    {incVideos && (
                      <div>
                        <p className="text-xs text-muted mb-2">
                          Videos ({videosList.length})
                        </p>
                        {videosList.length > 0 ? (
                          <div className="space-y-1">
                            {videosList.map((vid: string, idx: number) => (
                              <button
                                key={idx}
                                onClick={() => openModal('video', vid)}
                                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-surface2 border border-custom hover:border-cyan transition-colors text-sm text-cyan text-left"
                              >
                                <span className="text-[10px] uppercase font-bold bg-cyan-soft text-cyan px-1 rounded flex-shrink-0">VID</span>
                                <span className="truncate">{vid.split('/').pop()}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-dim">None found</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right column - Tab content with max height and scroll */}
            <div className="p-6">
              <div className="max-h-[600px] overflow-y-auto pr-2">
                {tab === 'overview' && (
                  <div className="bg-cyan-soft border border-cyan/40 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-cyan">✦</span>
                      <span className="text-xs font-bold uppercase tracking-wider text-cyan">SCRAPR ANALYSIS</span>
                    </div>
                    <div className="text-sm text-muted leading-relaxed prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{analysis}</ReactMarkdown>
                    </div>
                  </div>
                )}
                {tab === 'raw' && (
                  <pre className="bg-surface2 p-4 rounded-xl overflow-auto text-xs leading-relaxed">
                    {JSON.stringify(structuredData, null, 2)}
                  </pre>
                )}
                {tab === 'summary' && (
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown>{processedSummary}</ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <AssetModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={modalType}
        url={modalUrl}
      />
    </>
  );
}
