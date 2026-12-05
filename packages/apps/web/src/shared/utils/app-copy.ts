import { AppCopy } from '@pollium/readable-react/errors/copy';

const SESSION_ENDED = 'Your session ended. Sign in again.';

export const appCopy: AppCopy = {
    offline: 'You are offline. Science will catch up when the connection is back.',
    unknown: 'Something went wrong. Try again in a moment.',
    codes: {
        'Auth::Unauthorized': SESSION_ENDED,
        'Auth::InvalidToken': SESSION_ENDED,
        'RateLimit::TooManyRequests': 'Too many attempts. Wait a minute and try again.',
        'Request::InvalidId': 'That id is not valid.',
        'Request::InvalidPagination': 'That page of the list is not valid.',
        'Request::FileMissing': 'Choose a file first.',
        'Request::FileTooLarge': 'That file is too large.',
        'Request::ValidationFailed': 'Some fields are missing or not valid.',
        'Server::Internal': 'Something went wrong on our side. Try again in a moment.',
        'Lab::NoLab': 'Your account is not in a lab yet.',
        'Lab::SignInClosed': 'Sign in through Pollium.',
        'Iam::MissingRole': 'Your Pollium account does not have access to Science yet.',
        'Iam::DirectoryUnavailable': 'Pollium could not confirm your account. Try again in a moment.',
        'OAuth::InvalidHandoffCode': 'That sign-in expired before it finished. Try again.',
        'Template::NotFound': 'That template is not in the catalogue.'
    }
};
