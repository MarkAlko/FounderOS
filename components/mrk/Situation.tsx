import Link from 'next/link';
import type { InsightSentence } from '@/lib/insights/summaries';

export function Situation({ sentences }: { sentences: InsightSentence[] }) {
  if (sentences.length === 0) return null;
  return (
    <section className="mrk-card mrk-situation">
      <h2>מה המצב</h2>
      {sentences.map((sentence) => (
        <p key={sentence.text}>
          <Link href={sentence.href}>{sentence.text}</Link>
        </p>
      ))}
    </section>
  );
}
