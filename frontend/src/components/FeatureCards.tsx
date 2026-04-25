'use client';

const features = [
  {
    title: 'Instant Extraction',
    description: 'Scrape pages in seconds with headless browser automation and smart waiting strategies.',
    icon: '⚡',
  },
  {
    title: 'AI Analysis',
    description: 'LLM-powered extraction turns raw HTML into structured JSON based on your natural language prompt.',
    icon: '🧠',
  },
  {
    title: 'Clean Export',
    description: 'Get results as JSON or CSV, with assets (images, docs, videos) optionally downloaded and stored.',
    icon: '📦',
  },
];

export default function FeatureCards() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((f, i) => (
          <div
            key={i}
            className="bg-surface border border-custom rounded-2xl p-6 transition-transform hover:-translate-y-1 hover:border-cyan/50 animate-fadeUp"
            style={{ animationDelay: `${600 + i * 100}ms` }}
          >
            <div className="w-12 h-12 rounded-lg bg-cyan-soft border border-cyan flex items-center justify-center text-2xl mb-4">
              {f.icon}
            </div>
            <h3 className="font-syne font-bold text-lg mb-2">{f.title}</h3>
            <p className="text-sm text-muted leading-relaxed">{f.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
