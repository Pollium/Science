import { commandRunner } from '@/modules/fleet/services/commands';
import { Tool, ToolContext, ToolResult, said, toolOf } from '@/modules/fleet/services/tools/tool';
import { posix } from 'node:path';
import typia, { tags } from 'typia';

interface LookArgs{
    path: string;
    page: number & tags.Type<'uint32'> & tags.Minimum<1>;
}

const RENDERED = '.science/look.png';
const LONGEST_SIDE_PX = 1600;
const SENT_BYTES_MAX = 3_500_000;
const RENDER_TIMEOUT_MS = 120_000;
const PICTURES = new Set(['.png', '.jpg', '.jpeg']);
const PDF = '.pdf';
const PNG = 'image/png';

const quotedPath = (path: string): string => `'${path.replace(/'/g, `'\\''`)}'`;

const renderCommandOf = (path: string, page: number): string => posix.extname(path).toLowerCase() === PDF
    ? `mkdir -p .science && pdftoppm -png -f ${page} -l ${page} -scale-to ${LONGEST_SIDE_PX} -singlefile ${quotedPath(path)} .science/look`
    : `mkdir -p .science && python3 -c "import sys; from PIL import Image; image = Image.open(sys.argv[1]); image.thumbnail((${LONGEST_SIDE_PX}, ${LONGEST_SIDE_PX})); image.convert('RGB').save(sys.argv[2])" ${quotedPath(path)} ${RENDERED}`;

const rendered = async ({ run, pipeline, agent, workspace }: ToolContext, path: string, page: number): Promise<string | null> => {
    const { exitCode, tail } = await commandRunner.runCommand(run.labId, { workspaceId: workspace.id, pipelineId: pipeline.id, agentId: agent.id, title: `Render ${path} to look at it`, command: renderCommandOf(path, page), cwd: '.', timeoutMs: RENDER_TIMEOUT_MS });

    return exitCode === 0 ? null : `${path} could not be rendered (exit ${exitCode}).\n${tail}`;
};

const lookAt = async (context: ToolContext, { path, page }: LookArgs): Promise<string | ToolResult> => {
    const extension = posix.extname(path).toLowerCase();
    if(extension !== PDF && !PICTURES.has(extension)) return `look_at shows .pdf, .png and .jpg files, and ${path} is none of them.`;
    const original = extension === PDF ? null : await context.workspace.readBytes(path);
    const fits = original !== null && original.bytes.length <= SENT_BYTES_MAX;
    if(!fits){
        const failure = await rendered(context, path, page);
        if(failure !== null) return failure;
    }
    const { mediaType, bytes } = fits ? original : await context.workspace.readBytes(RENDERED);
    const shown = extension === PDF ? `page ${page} of ${path}` : path;

    return { ...said(`Here is ${shown}, as a reader would see it.`), pictures: [{ mediaType: fits ? mediaType : PNG, data: Buffer.from(bytes).toString('base64') }] };
};

export const lookAtFile: Tool = toolOf<LookArgs>({
    name: 'look_at',
    description: 'See a figure or a page with your own eyes. Give the path of a .png, .jpg or .pdf in the workspace and, for a PDF, the page to show, such as paper/build/main.pdf page 4 or figures/fig_strain.pdf page 1. Look at every figure you make before it goes into the paper, and at the built pages of the paper, since only then can you see overlaps, unreadable labels, wasted space, a table running past the margin or a figure that does not show its point.',
    parameters: typia.llm.parameters<LookArgs>(),
    validate: typia.createValidate<LookArgs>(),
    run: lookAt
});
