/// <reference types="vite/client" />
import 'reflect-metadata';
import { loadEnvironment } from '@/environment';
import { plugins } from '@/plugins';
import { listen } from '@pollium/readable/app/Application';
import { readable } from '@pollium/readable/app/readable';

loadEnvironment();
const { authenticate } = await import('@/modules/iam/services/authenticate');
listen(readable({ modules: import.meta.glob(['./modules/*/*/*.ts', '!./modules/*/tests/*.ts']), authenticate, plugins }));
