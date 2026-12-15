import type { Locale } from "@/lib/i18n";
import trail from "../../ming-shi-xuan/trail-thumb.webp";
import celadon from "../../ming-shi-xuan/celadon-thumb.webp";
import silk from "../../ming-shi-xuan/silk-thumb.webp";

const labels = {
  "zh-Hant": ["命・勢・選", "真生辰試讀核心兩段，三種呈現可選", "免費試讀"],
  "zh-Hans": ["命・势・选", "真生辰试读核心两段，三种呈现可选", "免费试读"],
  en: [
    "Nature, timing & choice",
    "Your own birth data, two core sections, three presentations",
    "Try for free",
  ],
};

// Use a document navigation so the preview has its own CSS and no checkout state.
export function MingShiXuanLink({ locale }: { locale: Locale }) {
  const [title, editions, action] = labels[locale];
  return (
    <a
      href={`/ming-shi-xuan/?lang=${locale}`}
      data-ming-shi-xuan-link
      className="my-5 flex items-center gap-3 border-y border-earth/30 py-4 text-ink sm:gap-5"
    >
      <span
        aria-hidden="true"
        className="grid w-[30%] max-w-40 shrink-0 grid-cols-2 gap-0.5"
      >
        <img src={trail} alt="" className="aspect-square w-full object-cover" />
        <img
          src={celadon}
          alt=""
          className="aspect-square w-full object-cover"
        />
        <img
          src={silk}
          alt=""
          className="col-span-2 aspect-[3/1] w-full object-cover"
        />
      </span>
      <span className="min-w-0">
        <strong className="block font-display text-xl leading-snug text-pine">
          {title}
        </strong>
        <span className="mt-1 block text-sm leading-6 text-ink-soft">
          {editions}
        </span>
        <span className="mt-1 block text-sm font-semibold text-pine underline underline-offset-4">
          {action} →
        </span>
      </span>
    </a>
  );
}
