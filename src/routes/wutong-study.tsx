import { createFileRoute } from "@tanstack/react-router";
import { homeTree } from "@/components/home-tree";
import { customerChrome as t } from "@/lib/customer-chrome";
import { useDisplayLanguage, engineLocaleFor } from "@/lib/display-language";
import { languagePath } from "@/lib/language-routing";
import { pageHead } from "@/lib/route-meta";

export const Route = createFileRoute("/wutong-study")({ head: pageHead, component: WutongStudy });

function WutongStudy() {
  const language = useDisplayLanguage(state => state.language);
  return <main className="mx-auto max-w-4xl space-y-6 px-4 py-8" data-wutong-study-page>
    <header className="seal-border rounded-2xl bg-cream/95 p-6 sm:p-8">
      <p className="text-[11px] font-semibold tracking-[0.22em] text-cinnabar">ZHAOWU · {t('命理知識導覽', '命理知识导览', 'STUDY DIRECTORY')}</p>
      <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">{t('命理知識', '命理知识', 'Chinese Astrology')}</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-soft">
        {t('依命盤、五行、測驗與文章四條線索整理，點選卡片直接前往對應頁面。', '依命盘、五行、测验与文章四条线索整理，点击卡片直接前往对应页面。', 'Browse charts, five-element guides, self-reflection quizzes and essays in four clear sections.')}
      </p>
    </header>
    <nav role="tablist" aria-label={t('命理知識分類', '命理知识分类', 'Study sections')} className="flex flex-wrap gap-2">
      {homeTree(t, engineLocaleFor(language)).map(node => <a key={node.id} role="tab" href={`#wutong-${node.id}`} className="inline-flex min-h-11 items-center rounded-full border border-line/70 bg-cream/85 px-4 py-2 text-sm text-ink transition hover:border-pine/50">{node.title}</a>)}
    </nav>
    <div className="grid gap-5 md:grid-cols-2">
      {homeTree(t, engineLocaleFor(language)).map(node => <section key={node.id} id={`wutong-${node.id}`} className="seal-border rounded-2xl bg-paper/90 p-5 sm:p-6">
        <h2 className="border-b border-line pb-2.5 font-display text-2xl text-ink">{node.title}</h2>
        <p className="mt-2 text-xs leading-5 text-ink-mute">{node.hint}</p>
        {node.groups.map(group => <div key={group.id} className="mt-4">
          {group.id !== 'today-guide' && <h3 className="text-xs font-semibold tracking-[0.12em] text-cinnabar">{group.title}</h3>}
          <ul className="mt-2 space-y-2">{group.children.map(leaf => {
            const href = leaf.kind === 'link' ? leaf.href : leaf.section === 'form' ? '/#birth-form' : `/#${leaf.section}`;
            return <li key={href}>
              <a className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line/70 bg-cream/85 px-4 py-2.5 text-sm text-ink transition hover:border-pine/50" href={href.endsWith('.html') ? href : languagePath(href, language)}>
                <span>
                  <strong className="block font-medium text-ink">{leaf.title}</strong>
                  {leaf.hint ? <span className="mt-0.5 block text-xs leading-5 text-ink-mute">{leaf.hint}</span> : null}
                </span>
                <span aria-hidden="true" className="shrink-0 text-cinnabar">→</span>
              </a>
            </li>;
          })}</ul>
        </div>)}
      </section>)}
    </div>
  </main>;
}
