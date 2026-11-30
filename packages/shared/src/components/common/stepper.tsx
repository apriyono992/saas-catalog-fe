import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StepItem {
  id: string | number
  label: string
  description?: string
}

interface StepperProps {
  steps: StepItem[]
  currentStep: number // 1-indexed
  onStepClick?: (stepIndex: number) => void
  className?: string
}

export function Stepper({ steps, currentStep, onStepClick, className }: StepperProps) {
  return (
    <nav aria-label="Progress" className={cn('w-full', className)}>
      <ol className="flex items-center justify-between">
        {steps.map((step, index) => {
          const stepNumber = index + 1
          const isCompleted = stepNumber < currentStep
          const isCurrent = stepNumber === currentStep
          const isClickable = Boolean(onStepClick && isCompleted)

          return (
            <li
              key={step.id}
              className={cn(
                'relative flex-1',
                index !== steps.length - 1 &&
                  'after:content-[""] after:w-full after:h-0.5 after:bg-border after:inline-block after:absolute after:top-4 after:left-1/2 after:z-0',
                index !== steps.length - 1 && isCompleted && 'after:bg-primary'
              )}
            >
              <div
                className={cn(
                  'group relative flex flex-col items-center text-center select-none',
                  isClickable ? 'cursor-pointer' : 'cursor-default'
                )}
                onClick={() => {
                  if (isClickable) {
                    onStepClick?.(stepNumber)
                  }
                }}
              >
                <span
                  className={cn(
                    'relative z-10 flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                    isCompleted && 'bg-primary text-primary-foreground',
                    isCurrent && 'border-2 border-primary bg-background text-primary font-bold shadow-xs',
                    !isCompleted && !isCurrent && 'border-2 border-border bg-muted/40 text-muted-foreground'
                  )}
                >
                  {isCompleted ? <Check className="size-4 stroke-[2.5]" /> : stepNumber}
                </span>

                <span className="mt-2 flex flex-col items-center">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      isCurrent && 'text-foreground font-semibold',
                      isCompleted && 'text-foreground',
                      !isCompleted && !isCurrent && 'text-muted-foreground'
                    )}
                  >
                    {step.label}
                  </span>
                  {step.description && (
                    <span className="hidden sm:inline text-[10px] text-muted-foreground">
                      {step.description}
                    </span>
                  )}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
