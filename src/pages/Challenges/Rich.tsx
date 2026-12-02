import { Tex } from '../../components/ui'

/** Text with inline math between $…$ delimiters. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('$') && p.endsWith('$') && p.length > 1 ? <Tex key={i}>{p.slice(1, -1)}</Tex> : <span key={i}>{p}</span>,
      )}
    </>
  )
}
