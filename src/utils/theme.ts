const BRAND_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

function parseHexColor(color: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return null;
  const hex = match[1];
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
}

function mix(
  color: [number, number, number],
  target: [number, number, number],
  amount: number,
): [number, number, number] {
  return color.map((channel, index) =>
    Math.round(channel + (target[index] - channel) * amount),
  ) as [number, number, number];
}

function palette(base: [number, number, number]): Record<number, string> {
  const shades: Record<number, string> = {};
  const white: [number, number, number] = [255, 255, 255];
  const lightMix: Record<number, number> = {
    50: 0.94,
    100: 0.86,
    200: 0.72,
    300: 0.55,
    400: 0.34,
    500: 0.15,
  };
  const darkMix: Record<number, number> = {
    700: 0.16,
    800: 0.28,
    900: 0.4,
  };

  for (const step of BRAND_STEPS) {
    const color =
      step < 600
        ? mix(base, white, lightMix[step])
        : step === 600
          ? base
          : mix(base, [0, 0, 0], darkMix[step]);
    shades[step] = color.join(" ");
  }

  return shades;
}

export function applyBrandColor(
  color: string | null | undefined,
  root: Pick<CSSStyleDeclaration, "setProperty" | "removeProperty"> =
    document.documentElement.style,
): () => void {
  const rgb = color ? parseHexColor(color) : null;
  if (!rgb) return () => undefined;

  const shades = palette(rgb);
  for (const [step, value] of Object.entries(shades)) {
    root.setProperty(`--brand-${step}`, value);
  }

  return () => {
    for (const step of BRAND_STEPS) {
      root.removeProperty(`--brand-${step}`);
    }
  };
}
