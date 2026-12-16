import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

interface PageHeaderProps {
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0.96, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex min-w-0 flex-col gap-5 border-b border-linen pb-8 md:flex-row md:items-end md:justify-between"
    >
      <div className="min-w-0 max-w-2xl space-y-2.5">
        <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-crimson uppercase">
          <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-crimson" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-charcoal sm:text-5xl">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-charcoal-soft">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-3">{actions}</div> : null}
    </motion.div>
  )
}
