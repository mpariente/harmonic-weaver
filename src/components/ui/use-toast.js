import { toast as sonnerToast } from 'sonner';

/**
 * shadcn-compatible toast facade backed by sonner.
 * Accepts: { title, description, variant: 'default' | 'destructive' }
 */
export function toast({ title, description, variant, duration } = {}) {
    const message = title ?? description ?? '';
    const opts = {
        description: title ? description : undefined,
        duration
    };
    if (variant === 'destructive') return sonnerToast.error(message, opts);
    return sonnerToast(message, opts);
}

export function useToast() {
    return { toast };
}
