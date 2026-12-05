import { COMMENT } from '@/modules/fleet/services/draft';
import { templates } from '@/modules/templates/services/catalogue';

const DOCUMENT_CLASS = /\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/;
const PACKAGES = /\\(?:usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g;
const BIBLIOGRAPHIES = /\\(?:bibliography|addbibresource)\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g;
const BIB = '.bib';

export const sourceOf = (bytes: Buffer): string => bytes.toString('latin1').replace(COMMENT, '$1');

export const classOf = (source: string): string | null => DOCUMENT_CLASS.exec(source)?.[1].trim() ?? null;

const packagesOf = (source: string): string[] => [...source.matchAll(PACKAGES)].flatMap(([, names]) => names.split(',').map((name) => name.trim()));

const bibOf = (name: string): string => name.toLowerCase().endsWith(BIB) ? name : `${name}${BIB}`;

export const bibliographiesOf = (source: string): string[] => [...source.matchAll(BIBLIOGRAPHIES)].flatMap(([, names]) => names.split(',').map((name) => name.trim()).filter((name) => name !== '').map(bibOf));

export const templateIdOf = (source: string): string | null => {
    const packages = packagesOf(source);
    const documentClass = classOf(source);
    const template = templates.find((entry) => packages.includes(entry.documentClass)) ?? templates.find((entry) => entry.documentClass === documentClass);

    return template?.id ?? null;
};
