import { useId } from 'react'
import type { LucideProps } from 'lucide-react'

// Lucide's heart and the slash of its heart-off icon (24 × 24 grid).
const HEART =
  'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'
const SLASH = 'm2 2 20 20'

/*
 * The pressed dislike icon: a solid heart with the slash of Lucide's HeartOff.
 * HeartOff itself is only open lines, so it can't be filled; here the heart is
 * filled and a gap is cut around the slash (mask) so the line stays visible.
 * Same props and look as a Lucide icon.
 */
export function FilledHeartOff({ size = 24, ...props }: LucideProps) {
  const maskId = useId()
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="#fff" />
        <path d={SLASH} stroke="#000" strokeWidth={5} />
      </mask>
      <path d={HEART} fill="currentColor" mask={`url(#${maskId})`} />
      <path d={SLASH} />
    </svg>
  )
}
