import typia from 'typia';

export interface Work{
    doi: string;
    title: string;
    authors: string[];
    venue: string;
    year: number | null;
    citedBy: number;
    openAccessUrl: string | null;
    abstract: string;
}

export type Resolution = { kind: 'found'; work: Work } | { kind: 'missing'; doi: string } | { kind: 'unreachable'; doi: string };

interface OpenAlexWork{
    doi: string | null;
    title: string | null;
    publication_year: number | null;
    cited_by_count: number;
    authorships: { author: { display_name: string } }[];
    primary_location: { source: { display_name: string } | null } | null;
    open_access: { oa_url: string | null };
    abstract_inverted_index: Record<string, number[]> | null;
}

const WORKS_URL = 'https://api.openalex.org/works/doi:';
const CLIENT = 'Science (https://science.pollium.io)';
const TIMEOUT_MS = 15_000;
const NOT_FOUND = 404;
const DOI_PREFIX = /^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:)/i;
const DOI_HOST = /^https:\/\/doi\.org\//;
const ARXIV = /^(?:arxiv:)?(\d{4}\.\d{4,5}|[a-z-]+(?:\.[a-z]{2})?\/\d{7})(?:v\d+)?$/i;
const ARXIV_DOI = '10.48550/arXiv.';

const parseWork = typia.json.createIsParse<OpenAlexWork>();

export const doiOf = (identifier: string): string => {
    const trimmed = identifier.trim();
    const arxiv = ARXIV.exec(trimmed);
    if(arxiv !== null) return `${ARXIV_DOI}${arxiv[1]}`;

    return trimmed.replace(DOI_PREFIX, '');
};

const abstractOf = (index: Record<string, number[]> | null): string => {
    if(index === null) return '';
    const words: string[] = [];
    for(const [word, positions] of Object.entries(index)){
        for(const position of positions) words[position] = word;
    }

    return words.filter((word) => word !== undefined).join(' ');
};

const workFrom = (doi: string, found: OpenAlexWork): Work => ({
    doi: found.doi === null ? doi : found.doi.replace(DOI_HOST, ''),
    title: found.title ?? '',
    authors: found.authorships.map(({ author }) => author.display_name),
    venue: found.primary_location?.source?.display_name ?? '',
    year: found.publication_year,
    citedBy: found.cited_by_count,
    openAccessUrl: found.open_access.oa_url,
    abstract: abstractOf(found.abstract_inverted_index)
});

const fetched = async (doi: string): Promise<Response | null> => {
    const path = doi.split('/').map(encodeURIComponent).join('/');
    try{
        return await fetch(`${WORKS_URL}${path}`, { headers: { 'user-agent': CLIENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    }catch{
        return null;
    }
};

export const resolveWork = async (identifier: string): Promise<Resolution> => {
    const doi = doiOf(identifier);
    const response = await fetched(doi);
    if(response?.status === NOT_FOUND) return { kind: 'missing', doi };
    const found = response?.ok === true ? parseWork(await response.text()) : null;
    if(found === null) return { kind: 'unreachable', doi };

    return { kind: 'found', work: workFrom(doi, found) };
};
