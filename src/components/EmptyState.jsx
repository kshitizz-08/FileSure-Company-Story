import { Inbox, RotateCcw } from 'lucide-react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

/**
 * Reusable empty-state panel providing clear, helpful context for empty arrays,
 * missing financial data, or empty filter selections.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'No Records Available',
  description,
  actionLabel,
  onAction,
}) {
  return (
    <Card className="py-10 px-6 text-center">
      <div className="mx-auto flex max-w-md flex-col items-center space-y-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0B1F3A]">
          <Icon className="h-6 w-6" />
        </span>
        <h2 className="font-display text-base font-bold text-[#0B1F3A]">{title}</h2>
        {description && (
          <p className="text-xs sm:text-sm leading-relaxed text-slate-600">{description}</p>
        )}
        {actionLabel && onAction && (
          <div className="pt-1">
            <Button variant="secondary" size="sm" onClick={onAction}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{actionLabel}</span>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
