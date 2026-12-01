'use client'

import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'

import { cn } from '@/lib/utils'

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        // Fluent ToggleSwitch: 40x20. Off is an outlined, empty track; on is filled with the accent.
        'peer inline-flex h-5 w-10 shrink-0 items-center rounded-full border px-[3px] outline-none transition-colors duration-100 focus-fluent disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=unchecked]:border-stroke-control-strong data-[state=unchecked]:bg-transparent data-[state=unchecked]:hover:bg-subtle-hover',
        'data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:hover:bg-brand-hover',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={
          'pointer-events-none block size-3 rounded-full transition-transform duration-150 ease-fluent-decelerate data-[state=unchecked]:translate-x-0 data-[state=unchecked]:bg-fg-secondary data-[state=checked]:translate-x-5 data-[state=checked]:bg-on-brand'
        }
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
