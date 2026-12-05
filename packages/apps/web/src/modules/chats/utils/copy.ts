import { toast } from '@heroui/react';
import { copyFor } from '@pollium/readable-react/errors/copy';
import { toError } from '@pollium/readable-react/http/ApiError';
import { ChatErrors } from '@science/contracts/chats/errors';

export const chatCopy = copyFor(ChatErrors, {
    NotFound: 'This conversation does not exist.',
    Busy: 'The lead is still answering. Send this once it has finished.',
    EmptyTurn: 'Write a message or attach a file first.',
    FilesTooLarge: 'The attached files are too long to send together. Attach fewer or shorter ones.',
    InvalidTitle: 'A chat needs a name of at most 120 characters.'
});

export const toastFailure = (cause: unknown) => {
    const error = toError(cause);
    toast.danger(chatCopy(error) ?? error.message);
};
