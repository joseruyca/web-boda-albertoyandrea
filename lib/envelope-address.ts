// Coordinates are in the same 1000 × 625 space as the photographed envelope.
// Each row has its own safe width. The flap narrows as it approaches the seal.
const layouts = [
  {size: 84, baselines: [194], widths: [620]},
  {size: 73, baselines: [136, 232], widths: [735, 510]},
  {size: 52, baselines: [110, 180, 250], widths: [775, 635, 485]},
  {size: 40, baselines: [101, 154, 207, 260], widths: [785, 705, 575, 455]},
  {size: 32, baselines: [92, 135, 178, 221, 264], widths: [785, 745, 650, 540, 435]},
]

const link = /^(?:y|e|&|\+)$/i
const prefix = /^(?:para|de|del|la|las|los|el|y|e|&|\+)$/i

/** Measure ink in ems, so resizing the envelope never needs a second layout. */
export function envelopeAddress(guest: string | undefined, measure: (text: string) => number) {
  const name = guest?.normalize().replace(/([+&])/g, ' $1 ').trim().replace(/\s+/gu, ' ') || 'ti'
  const address = 'Para ' + name
  const cache = new Map<string, number>()
  function width(text: string) {
    if (!cache.has(text)) cache.set(text, measure(text))
    return cache.get(text)!
  }
  function place(lines: string[], size: number) {
    const {baselines} = layouts[lines.length - 1]
    return lines.map((text, i) => ({text, size, y: baselines[i]}))
  }

  const single = Math.min(layouts[0].size, layouts[0].widths[0] / width(address))
  if (single >= 68) return place([address], single)

  // Keep the two addressees together even when another break would fit slightly larger type.
  const words = address.split(' ')
  const pair = layouts[1]
  let best = place([address], single)
  for (let i = 2; i < words.length; i++) {
    if (prefix.test(words[i - 1])) continue
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const size = Math.min(pair.size, ...lines.map((s, j) => pair.widths[j] / width(s)))
    if (link.test(words[i]) && size >= 48) return place(lines, size)
    if (size > best[0].size) best = place(lines, size)
  }
  if (best[0].size >= layouts[2].size) return best

  // Long household labels. Keep short particles with the following name.
  const groups = words.reduceRight<string[]>((list, word) => {
    if (list.length && prefix.test(word)) list[0] = word + ' ' + list[0]
    else list.unshift(word)
    return list
  }, [])

  function fit(parts: string[], space: string) {
    for (const layout of layouts.slice(2)) {
      for (let size = layout.size; size > best[0].size; size--) {
        const lines: string[] = []
        let next = 0
        for (const limit of layout.widths) {
          let line = ''
          while (next < parts.length) {
            const candidate = line ? line + space + parts[next] : parts[next]
            if (width(candidate) * size > limit) break
            line = candidate
            next++
          }
          if (!line) break
          lines.push(line)
          if (next === parts.length) {
            if (lines.length === layout.widths.length) best = place(lines, size)
            break
          }
        }
      }
    }
  }
  fit(groups, ' ')
  // An unbroken label can otherwise be wider than every row, even in small type.
  if (best[0].size < 29) {
    const letters = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('es').segment(address), s => s.segment)
      : Array.from(address)
    fit(letters, '')
  }
  return best
}
