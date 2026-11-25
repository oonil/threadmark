import { Link, NavLink } from 'react-router'
import { brand } from '@/app/brand'
import { howItWorksPath } from '@/app/paths'

const navLink = 'flex min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-muted aria-[current=page]:text-link sm:px-3'

export function PublicHeader() {
  return (
    <header>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 px-4 py-2 sm:px-5">
        <Link to="/" className="flex min-h-11 items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-sidebar text-white">
            <img src="/favicon.svg" alt="" className="size-6" />
          </span>
          {brand}
        </Link>
        <nav aria-label="Site navigation" className="flex items-center gap-1">
          <NavLink to={howItWorksPath} className={navLink}>How it works</NavLink>
          <Link to="/join" className={navLink}>Join</Link>
        </nav>
      </div>
    </header>
  )
}
