const paths = {
  "menu": "M3 5h14M3 10h14M3 15h14",
  "next": "m8 5 5 5-5 5",
  "arrow": "m5 15 10-10M6 5h9v9",
  "plus": "M4 10h12M10 4v12",
  "minus": "M4 10h12",
  "music": "M8 14V5l8-2v9M8 14c0 3-5 4-5 1s5-4 5-1Zm8-2c0 3-5 4-5 1s5-4 5-1Z",
  "guide": "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-4-3-2 5-4 1 2-5Z"
} as const;

export function HomeLineIcon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
