import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navbar } from '../components/home/Navbar';
import { Footer } from '../components/home/Footer';
import { FEATURE_PAGES } from '../config/featurePages';

export const FeaturePage: React.FC = () => {
  const { slug } = useParams();
  const page = FEATURE_PAGES.find(item => item.slug === slug);
  return <div className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white">
    <Navbar />
    <main className="max-w-4xl mx-auto px-5 py-12 sm:py-16 space-y-8">
      {!slug ? <>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Explore WriterMD features</h1>
        <p className="text-neutral-600 dark:text-neutral-400">Choose a Markdown workflow and learn how to use it in WriterMD.</p>
        <div className="grid sm:grid-cols-2 gap-4">{FEATURE_PAGES.map(item => <Link key={item.slug} to={`/features/${item.slug}`} className="border border-neutral-200 dark:border-neutral-800 rounded-md p-5 hover:border-brand-500"><h2 className="font-semibold text-lg">{item.headline}</h2><p className="text-sm mt-2 text-neutral-600 dark:text-neutral-400">{item.description}</p></Link>)}</div>
        <Link className="text-brand-600 dark:text-brand-400" to="/mcp">Connect your AI assistants with WriterMD MCP</Link>
      </> : page ? <>
        <Link to="/features" className="text-sm text-brand-600 dark:text-brand-400">All features</Link>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{page.headline}</h1>
        <p className="text-lg text-neutral-600 dark:text-neutral-400">{page.description}</p>
        <Link to={page.slug === 'markdown-viewer' ? '/documents' : '/editor'} className="inline-flex rounded-sm px-4 py-2 bg-brand-600 text-white font-semibold">{page.slug === 'markdown-viewer' ? 'Open a Markdown file' : 'Start writing free'}</Link>
        {page.sections.map(section => <section key={section.heading} className="space-y-3"><h2 className="text-xl font-semibold">{section.heading}</h2><p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">{section.body}</p></section>)}
        <section className="space-y-3"><h2 className="text-xl font-semibold">Example Markdown</h2><pre className="overflow-x-auto rounded-md p-4 bg-neutral-100 dark:bg-neutral-900 text-sm"><code>{page.example}</code></pre></section>
        <Link to={page.guide} className="text-brand-600 dark:text-brand-400 font-medium">{page.guideLabel}</Link>
      </> : <><h1 className="text-3xl font-semibold">Feature not found</h1><Link to="/features">Explore all features</Link></>}
    </main>
    <Footer />
  </div>;
};
