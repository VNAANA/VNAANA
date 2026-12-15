import type { MouseEvent } from 'react'
import { Compass, Sparkles } from 'lucide-react'

// label: the key of the page's name in the nav strings
export const MAIN_PAGES = [
  { label: 'forYou', href: '/', Icon: Sparkles },
  { label: 'explore', href: '#explore', Icon: Compass },
] as const

/* The page shown next to the navigation, marked as current in the sidebar and tab bar. */
export type MainPage = (typeof MAIN_PAGES)[number]['label']

/*
 * A click on a link to the page that is already open (same hash): scroll the
 * page back to its top instead of following the link, which would change nothing.
 */
export function scrollToTopIfOpen(event: MouseEvent<HTMLAnchorElement>) {
  const href = event.currentTarget.getAttribute('href')
  if (!href?.startsWith('#') || href !== window.location.hash) return
  event.preventDefault()
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}
