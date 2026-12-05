import { doiOf } from '@/modules/literature/services/openalex';
import { describe, expect, it } from 'vitest';

describe('openalex', () => {
    it('reads an arXiv id as its arXiv DOI and a DOI link as its DOI', () => {
        expect(doiOf('arXiv:2301.01234v2')).toBe('10.48550/arXiv.2301.01234');
        expect(doiOf('cond-mat/0601001')).toBe('10.48550/arXiv.cond-mat/0601001');
        expect(doiOf(' https://doi.org/10.1016/j.actamat.2021.116951 ')).toBe('10.1016/j.actamat.2021.116951');
        expect(doiOf('doi:10.1038/s41598-023-27644-x')).toBe('10.1038/s41598-023-27644-x');
    });
});
