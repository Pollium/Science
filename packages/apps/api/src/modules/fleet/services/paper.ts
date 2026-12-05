import { draftOf, sectionNamesOf } from '@/modules/fleet/services/draft';
import { FleetWorkspace } from '@/modules/fleet/services/workspace';
import DraftService from '@/modules/papers/services/drafts';
import { PaperDraft } from '@science/contracts/papers/domain';

export const PAPER = 'paper';
export const MAIN = `${PAPER}/main.tex`;

const sectionPath = (name: string): string => `${PAPER}/sections/${name}.tex`;

const readSection = async (workspace: FleetWorkspace, name: string): Promise<[string, string]> => [name, await workspace.readText(sectionPath(name)) ?? ''];

export const refreshDraft = async (pipelineId: string, workspace: FleetWorkspace, pdf: Uint8Array | null): Promise<PaperDraft> => {
    const present = new Set((await workspace.list()).map((file) => file.path));
    const main = present.has(MAIN) ? await workspace.readText(MAIN) ?? '' : '';
    const names = sectionNamesOf(main).filter((name) => present.has(sectionPath(name)));
    const sections = new Map(await Promise.all(names.map((name) => readSection(workspace, name))));

    return new DraftService().save(pipelineId, draftOf({ main, sections, folder: PAPER, files: present, pdf }));
};
