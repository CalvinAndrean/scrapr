'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '@/components/AuthContext';
import Hero from '@/components/Hero';
import ResultPanel from '@/components/ResultPanel';
import { toast } from 'sonner';
import DashboardLayout from '@/components/DashboardLayout';

interface Job {
  id: string;
  url: string;
  prompt: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress?: number;
  progress_message?: string;
  created_at: string;
  completed_at?: string;
  error?: string;
  result?: {
    summary?: string;
    extracted_data?: Record<string, any>;
    assets?: { images?: string[]; documents?: string[]; videos?: string[] };
    metadata?: Record<string, any>;
  };
  include_images?: boolean;
  include_documents?: boolean;
  include_videos?: boolean;
  page_depth?: number;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  
  // All hooks must be declared before any conditional returns
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [includeImages, setIncludeImages] = useState(true);
  const [includeDocuments, setIncludeDocuments] = useState(true);
  const [includeVideos, setIncludeVideos] = useState(false);
  const [pageDepth, setPageDepth] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedJobData, setSelectedJobData] = useState<Job | null>(null);
  const [loadingJobId, setLoadingJobId] = useState<string | null>(null);
  const [polling, setPolling] = useState<Set<string>>(new Set());
  const [initialFetchDone, setInitialFetchDone] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

  // Fetch jobs function with pagination support (6 per page)
  const fetchJobs = useCallback(async (page = 1, append = false) => {
    try {
      const limit = 6;
      const offset = (page - 1) * limit;
      const res = await axios.get<Job[]>(`${API_BASE}/api/jobs?limit=${limit}&offset=${offset}`);
      
      if (append) {
        setJobs(prev => [...prev, ...res.data]);
      } else {
        setJobs(res.data);
        setCurrentPage(page);
      }
      
      setHasMore(res.data.length === limit);
    } catch (e) {
      console.error('Failed to fetch jobs', e);
      toast.error('Failed to load jobs');
    } finally {
      setIsLoadingMore(false);
    }
  }, [API_BASE]);

  // Fetch jobs when user is authenticated (on mount and when auth state changes)
  useEffect(() => {
    if (user && !authLoading && !initialFetchDone) {
      fetchJobs(1, false); // reset to first page
      setInitialFetchDone(true);
    }
  }, [user, authLoading, fetchJobs, initialFetchDone]);

  // Periodic refresh every 30 seconds (reset to page 1)
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(() => {
      fetchJobs(1, false);
    }, 30000);
    
    return () => clearInterval(interval);
  }, [user, fetchJobs]);

  // Also fetch when window regains focus (for refresh scenario)
  useEffect(() => {
    if (!user) return;
    
    const handleFocus = () => {
      fetchJobs(1, false);
    };
    
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user, fetchJobs]);

  // Reset to first page when submitting a new job
  useEffect(() => {
    if (!initialFetchDone) return;
    setJobs([]);
    setCurrentPage(1);
    setHasMore(true);
    fetchJobs(1, false);
  }, []); // Empty dependency means this only runs when we want to manually reset (we'll trigger differently)

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    if (!hasMore || isLoadingMore || !sentinelRef.current) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          setIsLoadingMore(true);
          fetchJobs(currentPage + 1, true).then(() => {
            setCurrentPage(prev => prev + 1);
            setIsLoadingMore(false);
          });
        }
      },
      { threshold: 0.1 }
    );
    
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, currentPage, fetchJobs]);

  // Update selected job data when jobs list changes
  useEffect(() => {
    if (selectedJobId) {
      const updatedJob = jobs.find(j => j.id === selectedJobId);
      if (updatedJob) {
        // Merge with existing selected data to preserve result if present
        setSelectedJobData(prev => {
          if (!prev) return updatedJob;
          return { ...updatedJob, result: updatedJob.result || prev.result };
        });
      }
    }
  }, [jobs, selectedJobId]);

  const handleSelectJob = useCallback(async (job: Job) => {
    // If already selected, deselect and close result panel
    if (selectedJobId === job.id) {
      setSelectedJobId(null);
      setSelectedJobData(null);
      return;
    }
    
    // Set loading state for this job
    setLoadingJobId(job.id);
    
    try {
      // Always fetch fresh job details to ensure we have complete data
      const res = await axios.get<Job>(`${API_BASE}/api/scrape/${job.id}`);
      const fullJob = res.data;
      
      // Update jobs list with fresh data
      setJobs(prev =>
        prev.map(j => (j.id === job.id ? { ...j, ...fullJob } : j))
      );
      
      // Select the job
      setSelectedJobId(job.id);
      setSelectedJobData(fullJob);
      
      // Scroll to result panel
      setTimeout(() => {
        document.getElementById('result-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (e) {
      console.error('Failed to fetch job details', e);
      toast.error('Failed to load job details');
    } finally {
      setLoadingJobId(null);
    }
  }, [API_BASE, selectedJobId]);

  const submitJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Reset pagination and jobs list to show fresh state
    setJobs([]);
    setCurrentPage(1);
    setHasMore(true);
    
    // Auto-scroll to bottom to show job processing
    setTimeout(() => {
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'smooth'
      });
    }, 100);
    
    try {
      const res = await axios.post(`${API_BASE}/api/scrape`, {
        url,
        prompt,
        include_images: includeImages,
        include_documents: includeDocuments,
        include_videos: includeVideos,
        page_depth: pageDepth,
      });
      const jobId = res.data.job_id;
      fetchJobs(1, false); // refresh list from page 1
      startPolling(jobId);
      toast.success('Scrape job started');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start job');
    } finally {
      setLoading(false);
    }
  };

  const startPolling = (jobId: string) => {
    if (polling.has(jobId)) return;
    setPolling(prev => new Set(prev).add(jobId));
    const interval = setInterval(async () => {
      try {
        const res = await axios.get<Job>(`${API_BASE}/api/scrape/${jobId}`);
        const job = res.data;
        
        setJobs(prev =>
          prev.map(j => (j.id === jobId ? { ...j, ...job } : j))
        );
        
        // Update selected job if it's the one being polled
        if (selectedJobId === jobId) {
          setSelectedJobData(prev => prev ? { ...prev, ...job } : job);
        }
        
        if (job?.status === 'completed' || job?.status === 'failed') {
          clearInterval(interval);
          setPolling(prev => {
            const next = new Set(prev);
            next.delete(jobId);
            return next;
          });
          if (job?.status === 'completed') {
            // Auto-select completed job
            setSelectedJobId(jobId);
            setSelectedJobData(job);
            toast.success('Scrape job completed');
          } else {
            toast.error('Scrape job failed');
          }
        }
      } catch (e) {
        console.error('Polling error', e);
      }
    }, 2000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-12">
        <Hero
          url={url}
          setUrl={setUrl}
          prompt={prompt}
          setPrompt={setPrompt}
          includeImages={includeImages}
          setIncludeImages={setIncludeImages}
          includeDocuments={includeDocuments}
          setIncludeDocuments={setIncludeDocuments}
          includeVideos={includeVideos}
          setIncludeVideos={setIncludeVideos}
          pageDepth={pageDepth}
          setPageDepth={setPageDepth}
          loading={loading}
          onSubmit={submitJob}
        />
        {selectedJobData && selectedJobData.status === 'processing' && (
          <div className="max-w-6xl mx-auto px-4">
            <div className="bg-surface border border-custom rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FFFF00]/20 flex items-center justify-center">
                  <span className="animate-spin text-[#FFFF00]">⟳</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold">Processing...</h3>
                  <p className="text-sm text-muted">{selectedJobData.progress_message || 'Scraping in progress'}</p>
                </div>
              </div>
              <div className="w-full bg-surface2 rounded-full h-2">
                <div 
                  className="bg-cyan h-2 rounded-full transition-all duration-500"
                  style={{ width: `${selectedJobData.progress || 0}%` }}
                />
              </div>
              <p className="text-xs text-muted mt-2">{selectedJobData.progress || 0}% complete</p>
            </div>
          </div>
        )}
        {selectedJobData && selectedJobData.status === 'completed' && (
          <div className="max-w-6xl mx-auto px-4">
            <ResultPanel job={selectedJobData} />
          </div>
        )}
        {jobs.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 pb-12">
            <div className="flex items-center gap-4 mb-4">
              <h2 className="text-xl font-bold">Recent Jobs</h2>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {jobs.map(job => {
                const isSelected = selectedJobId === job.id;
                const isLoading = loadingJobId === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => !isLoading && handleSelectJob(job)}
                    className={`bg-surface rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                      isSelected 
                        ? 'border-2 border-cyan shadow-cyan-glow shadow-lg' 
                        : 'border border-custom hover:border-cyan/50'
                    } ${isLoading ? 'opacity-70 cursor-wait' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        job.status === 'completed' ? 'bg-[#00FF7F]/20 text-[#00FF7F]' :
                        job.status === 'failed' ? 'bg-[#FF3131]/20 text-[#FF3131]' :
                        'bg-[#FFFF00]/20 text-[#FFFF00]'
                      }`}>
                        {job.status}
                      </span>
                      {isSelected && (
                        <span className="text-xs text-cyan font-medium">Selected</span>
                      )}
                      {isLoading && (
                        <span className="text-xs text-cyan animate-pulse">Loading...</span>
                      )}
                      {polling.has(job.id) && !isSelected && !isLoading && (
                        <span className="text-xs text-cyan animate-pulse">polling…</span>
                      )}
                    </div>
                    {job.status === 'processing' && (
                      <>
                        <div className="w-full bg-surface2 rounded-full h-1.5 mb-2">
                          <div 
                            className="bg-cyan h-1.5 rounded-full transition-all duration-500"
                            style={{ width: `${job.progress || 0}%` }}
                          />
                        </div>
                        <p className="text-xs text-cyan truncate mb-2">{job.progress_message || 'Processing...'}</p>
                      </>
                    )}
                    <p className="text-sm font-medium truncate">{job.url}</p>
                    <p className="text-xs text-muted truncate mt-1">{job.prompt}</p>
                    <p className="text-xs text-dim mt-2">{new Date(job.created_at).toLocaleString()}</p>
                  </div>
                );
              })}
            </div>
            {/* Sentinel element for infinite scroll */}
            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-8">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-cyan">
                    <div className="w-5 h-5 border-2 border-cyan border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm">Loading more jobs...</span>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
