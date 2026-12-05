import { toast } from '@heroui/react';
import { ErrorCopy, describeError } from '@pollium/readable-react/errors/copy';

export const toastFailure = (cause: unknown, copy: ErrorCopy = describeError) => {
    toast.danger(copy(cause instanceof Error ? cause : new Error(String(cause))));
};
