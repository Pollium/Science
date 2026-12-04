import '@/assets/styles/index.css';
import ScienceLayout from '@/app/layouts/ScienceLayout';
import { appCopy } from '@/shared/utils/app-copy';
import { initTheme } from '@/shared/utils/theme';
import { mount } from '@pollium/readable-react/app/mount';

initTheme();

mount({
    name: 'science',
    apiUrl: import.meta.env.VITE_API_URL,
    pages: import.meta.glob('/src/modules/*/pages/**/{index,layout}.tsx'),
    layout: ScienceLayout,
    signIn: '/sign-in',
    home: '/',
    copy: appCopy
});
