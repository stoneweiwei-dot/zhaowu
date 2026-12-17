export function RoyalRoadFictions({ locale }: { locale: string }) {
  return (
    <p className="mt-2 text-sm leading-7 text-ink-soft [overflow-wrap:anywhere]" data-royal-road-fictions>
      {locale === "en" ? "Also serialized on Royal Road (author ZhaowuS):" : "本作亦在 Royal Road 連載（作者 ZhaowuS）："}{" "}
      <a className="text-[#954433] underline underline-offset-4" href="https://www.royalroad.com/profile/1155232/fictions" target="_blank" rel="noopener noreferrer">
        https://www.royalroad.com/profile/1155232/fictions
      </a>
    </p>
  );
}
