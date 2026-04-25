'use client';

interface HeroProps {
  url: string;
  setUrl: (v: string) => void;
  prompt: string;
  setPrompt: (v: string) => void;
  includeImages: boolean;
  setIncludeImages: (v: boolean) => void;
  includeDocuments: boolean;
  setIncludeDocuments: (v: boolean) => void;
  includeVideos: boolean;
  setIncludeVideos: (v: boolean) => void;
  pageDepth: number;
  setPageDepth: (v: number) => void;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function Hero({
  url, setUrl, prompt, setPrompt,
  includeImages, setIncludeImages,
  includeDocuments, setIncludeDocuments,
  includeVideos, setIncludeVideos,
  pageDepth, setPageDepth,
  loading, onSubmit
}: HeroProps) {
  return (
    <section className="relative pt-24 pb-16 px-4 text-center max-w-4xl mx-auto space-y-8">
      {/* Badge */}
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-soft border border-cyan/30 text-cyan text-xs font-medium mb-6 animate-fadeUp" style={{ animationDelay: '0ms' }}>
        <span className="w-2 h-2 rounded-full bg-cyan animate-pulse-dot" />
        AI-Powered Web Scraping
      </div>

      {/* H1 */}
      <h1 className="text-5xl md:text-7xl font-syne font-extrabold leading-tight tracking-tight mb-6 animate-fadeUp" style={{ animationDelay: '100ms' }}>
        Scrape anything.
        <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00D4FF] to-[#7DF9FF]">
          Understand everything.
        </span>
      </h1>

      {/* Subtext */}
      <p className="text-muted max-w-lg mx-auto mb-8 text-lg animate-fadeUp" style={{ animationDelay: '200ms' }}>
        Extract data, assets, and insights from any webpage with a single request.
        No infrastructure required.
      </p>

      {/* Form */}
      <form onSubmit={onSubmit} className="max-w-2xl mx-auto space-y-4 animate-fadeUp" style={{ animationDelay: '300ms' }}>
        <div className="flex flex-col gap-3 p-2 bg-surface border border-custom rounded-2xl shadow-lg">
          {/* URL Input */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-surface2/50">
            <svg className="w-5 h-5 text-cyan flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0 3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            <input
              type="url"
              placeholder="https://example.com"
              required
              className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-dim"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          {/* Divider */}
          <div className="px-3">
            <div className="h-px bg-border" />
          </div>

          {/* Prompt Input */}
          <div className="px-3 pb-3">
            <input
              type="text"
              placeholder="What do you want to scrape? E.g., product names, prices, descriptions"
              required
              className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder:text-dim"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-center gap-8 text-sm">
          <label className="flex items-center gap-2 cursor-pointer group">
            <input type="checkbox" checked={includeImages} onChange={(e) => setIncludeImages(e.target.checked)} className="hidden peer" />
            <span className="w-4 h-4 border-2 border-cyan rounded flex items-center justify-center peer-checked:bg-cyan peer-checked:[&::after]:content-['✓'] peer-checked:[&::after]:text-[#0A0A0F] peer-checked:[&::after]:text-xs after:leading-none after:font-bold after:inline-block after:ml-0.5 transition-colors" />
            <span className="text-muted group-hover:text-foreground transition-colors">Include images</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input type="checkbox" checked={includeDocuments} onChange={(e) => setIncludeDocuments(e.target.checked)} className="hidden peer" />
            <span className="w-4 h-4 border-2 border-cyan rounded flex items-center justify-center peer-checked:bg-cyan peer-checked:[&::after]:content-['✓'] peer-checked:[&::after]:text-[#0A0A0F] peer-checked:[&::after]:text-xs after:leading-none after:font-bold after:inline-block after:ml-0.5 transition-colors" />
            <span className="text-muted group-hover:text-foreground transition-colors">Include documents</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input type="checkbox" checked={includeVideos} onChange={(e) => setIncludeVideos(e.target.checked)} className="hidden peer" />
            <span className="w-4 h-4 border-2 border-cyan rounded flex items-center justify-center peer-checked:bg-cyan peer-checked:[&::after]:content-['✓'] peer-checked:[&::after]:text-[#0A0A0F] peer-checked:[&::after]:text-xs after:leading-none after:font-bold after:inline-block after:ml-0.5 transition-colors" />
            <span className="text-muted group-hover:text-foreground transition-colors">Include videos</span>
          </label>
        </div>

        {/* Page Depth */}
        <div className="flex items-center justify-center gap-4 text-sm text-muted">
          <label className="flex items-center gap-3 cursor-pointer">
            <span>Page Depth:</span>
            <input
              type="range"
              min="1"
              max="5"
              value={pageDepth}
              onChange={(e) => setPageDepth(parseInt(e.target.value))}
              className="w-32 h-2 bg-surface2 rounded-lg appearance-none cursor-pointer accent-cyan"
            />
            <span className="w-8 text-center text-cyan font-bold">{pageDepth}</span>
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="mx-auto px-8 py-3 rounded-xl bg-[#00D4FF] text-[#0A0A0F] font-bold shadow-cyan-glow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-95 transition-all disabled:opacity-50 animate-fadeUp"
          style={{ animationDelay: '400ms' }}
        >
          {loading ? 'Processing...' : 'Scrape Now →'}
        </button>
      </form>
    </section>
  );
}
