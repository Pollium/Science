import { plugins } from '@/plugins';
import { readable } from '@pollium/readable/app/readable';
import { useApp as useSharedApp } from '@pollium/readable/testing/harness';

export const useApp = () => useSharedApp({ createApp: () => readable({ plugins }) });
