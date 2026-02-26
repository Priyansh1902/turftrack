export const NEON_COLORS = [
  '#00D9FF',
  '#FF0055',
  '#00FF88',
  '#B026FF',
  '#FFD600',
  '#FF6B00',
  '#00FFD9',
  '#FF00D9',
  '#88FF00',
  '#D900FF',
];

export function getRandomNeonColor(): string {
  return NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)];
}

export function hexToRGBA(hex: string, alpha: number = 1): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9A-F]{6}$/i.test(hex);
}
