import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { posts } from '@/data/blog';

const displayDate = (date: string) => new Intl.DateTimeFormat('en-ZA', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

export default function Blog({ slug, go }: { slug?: string; go: (path: string) => void }) {
  const post = posts.find(item => item.slug === slug);
  if (slug) return <article className="mx-auto max-w-3xl px-6 pb-24 pt-32">
    <a href="/blog" onClick={event => { event.preventDefault(); go('/blog'); }} className="inline-flex items-center gap-2 text-sm text-blue-300"><ArrowLeft size={16} /> All articles</a>
    {!post ? <h1 className="mt-6 text-3xl font-bold">Article unavailable</h1> : <>
      <div className="mt-8 text-sm font-semibold text-blue-300">{post.category} · <time dateTime={post.date}>{displayDate(post.date)}</time></div>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{post.title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-neutral-300">{post.summary}</p>
      {post.sections.map(([heading, body]) => <section key={heading} className="mt-8 border-t border-white/10 pt-6">
        <h2 className="text-xl font-bold">{heading}</h2><p className="mt-3 leading-relaxed text-neutral-300">{body}</p>
      </section>)}
    </>}
  </article>;
  return <section className="mx-auto max-w-6xl px-6 pb-24 pt-32">
    <p className="text-xs font-bold uppercase tracking-widest text-blue-300">VOWII AI Marketing</p>
    <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Blog</h1>
    <p className="mt-4 max-w-xl text-neutral-300">Field guides for South African businesses using AI, marketing technology and better campaign workflows.</p>
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map(item => <a href={`/blog/${item.slug}`} key={item.slug} onClick={event => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); go(`/blog/${item.slug}`); }
      }} className="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.035] p-6 hover:border-blue-400/40">
        <p className="text-xs font-semibold text-blue-300">{item.category} · <time dateTime={item.date}>{displayDate(item.date)}</time></p>
        <h2 className="mt-4 text-xl font-bold">{item.title}</h2>
        <p className="mb-4 mt-2 text-sm leading-relaxed text-neutral-400">{item.summary}</p>
        <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-blue-300">Read article <ArrowUpRight size={15} /></span>
      </a>)}
    </div>
  </section>;
}
