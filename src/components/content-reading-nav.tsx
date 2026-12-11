import { Link } from "@tanstack/react-router";
import { languagePath, seoPath } from "@/lib/language-routing.js";
import { knowledgeReading, READING_LABELS } from "@/lib/content-reading";
import { useI18n } from "@/lib/i18n";
import { routeMetaFor, routeMetaForLanguage } from "@/lib/route-meta";

type ReadingLink = { href: string; title: string };

export function ContentReadingNav({ previous, next, related }: {
  previous?: ReadingLink;
  next?: ReadingLink;
  related?: string[];
}) {
  const { locale } = useI18n();
  const labels = READING_LABELS[locale];
  return (
    <nav aria-label={labels.related} className="mx-auto my-6 w-full max-w-4xl rounded-xl border border-line bg-paper px-5 py-4 text-sm leading-7 text-ink" data-reading-nav>
      <ul className="grid gap-x-5 sm:grid-cols-2">
        {previous && <li>{labels.previous} · <a className="underline underline-offset-4" rel="prev" href={previous.href}>{previous.title}</a></li>}
        {next && <li>{labels.next} · <a className="underline underline-offset-4" rel="next" href={next.href}>{next.title}</a></li>}
      </ul>
      {related?.length ? (
        <>
          <h2 className="font-semibold">{labels.related}</h2>
          <ul className="flex flex-wrap gap-x-5">
            {related.map((path) => {
              const entry = routeMetaFor(path);
              return entry && <li key={path}><Link className="underline underline-offset-4" to={path}>{routeMetaForLanguage(entry, locale).title}</Link></li>;
            })}
          </ul>
        </>
      ) : null}
    </nav>
  );
}

export function KnowledgeReadingNav({ path }: { path: string }) {
  const { locale } = useI18n();
  const { previous, next, related } = knowledgeReading(path);
  function articleLink(path: string | undefined) {
    if (!path) return undefined;
    const entry = routeMetaFor(path);
    return entry ? { href: seoPath(languagePath(path, locale)), title: routeMetaForLanguage(entry, locale).title } : undefined;
  }
  return <ContentReadingNav previous={articleLink(previous)} next={articleLink(next)} related={related} />;
}
