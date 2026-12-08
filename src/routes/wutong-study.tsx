import { createFileRoute } from "@tanstack/react-router";
import { homeTree } from "@/components/home-tree";
import { customerChrome as t } from "@/lib/customer-chrome";
import { useDisplayLanguage } from "@/lib/display-language";
import { languagePath } from "@/lib/language-routing";
import { pageHead } from "@/lib/route-meta";

export const Route = createFileRoute("/wutong-study")({ head: pageHead, component: WutongStudy });

function WutongStudy() {
  const language = useDisplayLanguage(state => state.language);
  return <main className="mx-auto max-w-3xl px-6 py-10">
    <h1 className="font-serif text-3xl">{t('命理知識', '命理知识', 'Chinese Astrology')}</h1>
    {homeTree(t).map(node => <section key={node.id} className="mt-8">
      <h2 className="border-b border-current/25 pb-2 font-serif text-2xl">{node.title}</h2>
      {node.groups.map(group => <div key={group.id} className="mt-4">
        {group.id !== 'today-guide' && <h3 className="font-semibold">{group.title}</h3>}
        <ul>{group.children.map(leaf => {
          const href = leaf.kind === 'link' ? leaf.href : leaf.section === 'form' ? '/#birth-form' : `/#${leaf.section}`;
          return <li key={href}><a className="inline-block py-2 underline underline-offset-4" href={href.endsWith('.html') ? href : languagePath(href, language)}>{leaf.title}</a></li>;
        })}</ul>
      </div>)}
    </section>)}
  </main>;
}
