// Color math for hex values: parsing, alpha blending, srgb mixing and WCAG contrast.

/** Red, green, blue in 0–255 and alpha in 0–1. */
export type Rgba = readonly [number, number, number, number]

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

export function isHex(value: string): boolean {
  return HEX.test(value.trim())
}

export function parseHex(value: string): Rgba {
  const raw = value.trim()
  if (!isHex(raw)) {
    throw new Error(`not a hex color: ${value}`)
  }
  let digits = raw.slice(1)
  if (digits.length <= 4) {
    digits = [...digits].map((d) => d + d).join('')
  }
  const byte = (i: number): number => parseInt(digits.slice(i, i + 2), 16)
  return [byte(0), byte(2), byte(4), digits.length === 8 ? byte(6) / 255 : 1]
}

export function toHex([r, g, b, a]: Rgba): string {
  const byte = (v: number): string =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0')
  return `#${byte(r)}${byte(g)}${byte(b)}${a < 1 ? byte(a * 255) : ''}`
}

/** Paints `top` over `bottom`; the result is as opaque as `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const a = top[3]
  return [
    top[0] * a + bottom[0] * (1 - a),
    top[1] * a + bottom[1] * (1 - a),
    top[2] * a + bottom[2] * (1 - a),
    bottom[3]
  ]
}

/** CSS `color-mix(in srgb, a percent%, b)`. */
export function mix(a: Rgba, b: Rgba, percent: number): Rgba {
  const p = percent / 100
  return [
    a[0] * p + b[0] * (1 - p),
    a[1] * p + b[1] * (1 - p),
    a[2] * p + b[2] * (1 - p),
    a[3] * p + b[3] * (1 - p)
  ]
}

function luminance([r, g, b]: Rgba): number {
  const channel = (v: number): number => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(a: Rgba, b: Rgba): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
