'use client';

import Link from 'next/link';
import { 
  Link2, 
  Cpu, 
  Download, 
  Sparkles, 
  FileImage, 
  FileJson, 
  Globe, 
  Timer, 
  Cloud, 
  Chrome, 
  CheckCircle, 
  Users,
  ArrowRight,
  ShoppingCart,
  Contact,
  Rss,
  Microscope
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#09090F] via-[#111118] to-[#17171F]">
      {/* Navbar */}
      <nav className="fixed top-4 left-4 right-4 z-50">
        <div className="max-w-7xl mx-auto">
          <div className="h-16 px-6 md:px-8 rounded-2xl bg-surface/80 backdrop-blur border border-custom flex items-center justify-between">
            <Link href="/" className="flex items-center gap-1">
              <span className="font-syne text-2xl font-bold tracking-tight text-foreground">
                Scrap<span className="text-cyan">r</span>
              </span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/login">
                <button className="px-4 py-2 text-sm font-medium text-foreground hover:text-cyan transition-colors">
                  Log in
                </button>
              </Link>
              <Link href="/register">
                <button className="px-4 py-2 text-sm font-bold bg-cyan text-[#0A0A0F] rounded-md hover:bg-cyan/90 transition-colors">
                  Sign up
                </button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-soft border border-cyan/30 text-cyan text-xs font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-cyan animate-pulse" />
            AI-Powered Web Scraping
          </div>
          <h1 className="text-5xl md:text-7xl font-syne font-extrabold leading-tight tracking-tight mb-6">
            Scrape anything.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00D4FF] to-[#7DF9FF]">
              Understand everything.
            </span>
          </h1>
          <p className="text-muted max-w-lg mx-auto mb-8 text-lg">
            Extract data, assets, and insights from any webpage with a single request.
            No infrastructure required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/register">
              <button className="px-8 py-3 rounded-xl bg-[#00D4FF] text-[#0A0A0F] font-bold shadow-cyan-glow hover:shadow-lg transition-all">
                Get Started Free
              </button>
            </Link>
            <Link href="/login">
              <button className="px-8 py-3 rounded-xl border border-custom text-foreground hover:bg-surface transition-all">
                Sign In
              </button>
            </Link>
          </div>
          <p className="text-xs text-dim mt-4">
            No auth required · Free 50 req/day · JSON & CSV export
          </p>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-10 px-4 border-y border-border bg-surface/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: '10K+', label: 'Active Users' },
              { value: '500K+', label: 'Pages Scraped' },
              { value: '99.9%', label: 'Uptime' },
              { value: '50/day', label: 'Free Requests' }
            ].map((stat, i) => (
              <div key={i}>
                <div className="text-3xl md:text-4xl font-bold text-cyan mb-1">{stat.value}</div>
                <div className="text-sm text-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">How it works</h2>
            <p className="text-lg text-muted max-w-2xl mx-auto">Three simple steps to extract data from any website.</p>
          </div>
          
          {/* Timeline connector (desktop) */}
          <div className="hidden md:block relative">
            {/* Horizontal line */}
            <div className="absolute top-16 left-0 right-0 h-0.5 bg-gradient-to-r from-cyan/20 via-cyan/50 to-cyan/20"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {[
              {
                step: '1',
                title: 'Enter URL & Prompt',
                desc: 'Provide the webpage URL and describe what data you want to extract in plain English.',
                Icon: Link2
              },
              {
                step: '2',
                title: 'AI Extracts Data',
                desc: 'Our AI analyzes the page and extracts the exact information you need—no coding required.',
                Icon: Cpu
              },
              {
                step: '3',
                title: 'Download Results',
                desc: 'Get structured JSON or CSV immediately. Download assets automatically or export to your tools.',
                Icon: Download
              }
            ].map((item, i) => (
              <div key={i} className="group relative p-6 rounded-xl border border-custom bg-card hover:border-cyan transition-all duration-300 hover:bg-surface/80 hover:shadow-lg hover:shadow-cyan/10 hover:-translate-y-1">
                {/* Icon circle with step number inside */}
                <div className="relative w-16 h-16 mx-auto mb-6 rounded-full bg-cyan/10 border-2 border-cyan/30 flex items-center justify-center group-hover:bg-cyan/20 group-hover:border-cyan/50 transition-colors duration-300">
                  <item.Icon className="w-7 h-7 text-cyan" />
                  <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-cyan text-[#0A0A0F] text-sm font-bold flex items-center justify-center border-2 border-background">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2 text-center group-hover:text-cyan transition-colors">{item.title}</h3>
                <p className="text-muted text-center">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section (expanded) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-surface/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">Everything you need to scrape at scale</h2>
            <p className="text-lg text-muted max-w-2xl mx-auto">Powerful features designed for developers, researchers, and teams.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { title: 'AI-Powered Extraction', desc: 'Use natural language prompts to extract exactly what you need—no XPath or CSS selectors required.', Icon: Sparkles },
              { title: 'Smart Asset Downloads', desc: 'Automatically detect and download images, PDFs, videos, and other files from any page.', Icon: FileImage },
              { title: 'Structured Output', desc: 'Receive clean JSON or CSV ready for analysis, databases, or spreadsheets.', Icon: FileJson },
              { title: 'API-First Design', desc: 'RESTful API with async job processing. Webhooks for real-time notifications.', Icon: Globe },
              { title: 'Rate Limit Headroom', desc: '50 free requests daily. Scale to millions with enterprise plans.', Icon: Timer },
              { title: 'Zero Infrastructure', desc: 'No servers to manage. We handle scaling, retries, and storage.', Icon: Cloud }
            ].map((feat, i) => (
              <div key={i} className="group p-6 rounded-xl border border-custom bg-card hover:border-cyan transition-all duration-300 hover:bg-surface/80 hover:shadow-lg hover:shadow-cyan/10 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-lg bg-cyan/10 border border-cyan/20 flex items-center justify-center mb-4 group-hover:bg-cyan/20 group-hover:border-cyan/40 transition-colors duration-300">
                  <feat.Icon className="w-6 h-6 text-cyan group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2 group-hover:text-cyan transition-colors">{feat.title}</h3>
                <p className="text-muted">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">Built for any workflow</h2>
            <p className="text-lg text-muted max-w-2xl mx-auto">From market research to competitive intelligence.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                title: 'E-commerce & Pricing',
                desc: 'Track competitor prices, monitor product catalogs, and analyze reviews automatically.',
                Icon: ShoppingCart
              },
              {
                title: 'Lead Generation',
                desc: 'Extract contact info, company details, and business directories for outreach.',
                Icon: Contact
              },
              {
                title: 'Content Monitoring',
                desc: 'Get alerts when pages change. Track news, blogs, and social mentions.',
                Icon: Rss
              },
              {
                title: 'Research & Analysis',
                desc: 'Gather datasets for market research, academic studies, or data science projects.',
                Icon: Microscope
              }
            ].map((uc, i) => (
              <div key={i} className="flex gap-4 p-6 rounded-xl border border-custom bg-card hover:border-cyan/50 transition-all group hover:bg-surface/80">
                <div className="w-12 h-12 rounded-lg bg-cyan/10 border border-cyan/20 flex items-center justify-center flex-shrink-0 group-hover:bg-cyan/20 group-hover:border-cyan/40 transition-colors duration-300">
                  <uc.Icon className="w-6 h-6 text-cyan" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">{uc.title}</h3>
                  <p className="text-muted text-sm">{uc.desc}</p>
                </div>
                <div className="ml-auto flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowRight className="w-5 h-5 text-cyan" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="rounded-2xl p-8 sm:p-12 text-center border-2 border-cyan/50 bg-surface/50 hover:border-cyan transition-all">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Ready to start scraping?
            </h2>
            <p className="text-lg text-muted mb-8 max-w-2xl mx-auto">
              Create a free account and get 50 requests per day. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/register">
                <button className="px-8 py-3 rounded-xl bg-cyan text-[#0A0A0F] font-bold shadow-cyan-glow hover:shadow-lg hover:bg-cyan/90 transition-all">
                  Get Started Free
                </button>
              </Link>
              <Link href="/login">
                <button className="px-8 py-3 rounded-xl border border-cyan text-cyan hover:bg-cyan/10 transition-all">
                  Sign In
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background py-12 px-4 sm:px-6 lg:px-8 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <span className="font-syne text-xl font-bold text-foreground">Scrap<span className="text-cyan">r</span></span>
          </div>
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} Scrapr. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
