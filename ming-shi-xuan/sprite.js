// Each character is a single pixel. Alternate feet, blink and sash for walking.
const pixels = [
  "..........kkkkk.........",
  ".........khhbbbk........",
  ".........khbbkbk........",
  "..........kbbbk.........",
  "........krrgggrrk..rr...",
  "......kkbbbbbbbkkrr..r..",
  ".....kbhhhhhbbbbbkr.....",
  "....kbhhbbbhhbbbbbkr....",
  "...kbhbbbbbbbhbbbbk.r...",
  "...khbbkbkbbbbhbbbbk....",
  "...kbbksbskbbbkbbkbk....",
  "...kbksssksskkfkkbbk....",
  "...kkffkkfffffkkfkbk....",
  "..kskfffkkffffkkffkfk...",
  "..kskfffkwffffkwffksk...",
  "...kkxffkkffffkkfxkk....",
  "....ksxxffffffffxxk.....",
  ".....ksfffkffkfffk......",
  "......kkssskksskk.......",
  ".....kdjkwffwwkjdk......",
  "....kdljjkwwekjjldk.....",
  "...kdlljjjkwkjjjjldk....",
  "..kdlljjjjdkjjjjjjjdk...",
  "..kdjjjdrrgggrrdjjjdk...",
  "..kwwjdkddkgkddkdjwwk...",
  "...ksfklljkdkjllkfsk....",
  "....kklljjkdkkjllkk.....",
  ".....kdjjkdddkjjjdk.....",
  "....kdjjkkwwwwkjjjdk....",
  "....kgggdddddddggggk....",
  ".....kkkkkkkkkkkkkk.....",
  ".......kbbk..kbbk.......",
  "......kbhbk..kbhbk......",
  "......kkkkk..kkkkk......",
];
const robes = [
  ["174a46", "32936f", "84c887"],
  ["88362b", "d75026", "ff9859"],
  ["795638", "cf8c44", "f0c96f"],
  ["253d60", "526996", "a8c9da"],
  ["125065", "238e9d", "77e0cf"],
];
export function sprite(theme, frame = 0) {
  const [d, j, l] = robes[theme];
  const palette = {
    k: "142634",
    h: "49617a",
    b: "253549",
    g: "ffc75a",
    r: "c33827",
    s: "cf8053",
    f: "ffd89e",
    x: "f0916d",
    w: "fff7dc",
    e: "a5cac4",
    d,
    j,
    l,
  };
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 34;
  const ctx = c.getContext("2d");
  pixels.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (!palette[key]) return;
      if (
        frame === 1 &&
        (y === 14 || y === 15) &&
        (x === 8 || x === 9 || x === 14 || x === 15)
      )
        key = "f";
      const lift =
        y > 30 && ((frame === 2 && x < 12) || (frame === 3 && x > 12));
      ctx.fillStyle = "#" + palette[key];
      ctx.fillRect(x, y - (lift ? 1 : 0), 1, 1);
    }),
  );
  return c.toDataURL();
}
