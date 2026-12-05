import { addQuestion, addPaper, literatureSearch, resolvePaper } from '@/modules/fleet/services/tools/literature';
import { compilePaper, listFiles, readFile, runCommand, writeFile } from '@/modules/fleet/services/tools/files';
import { advanceStage, createAgent, finish } from '@/modules/fleet/services/tools/fleet';
import { addTask, assignTask, dropTask, finishTask, takeTask } from '@/modules/fleet/services/tools/tasks';
import { askResearcher, commentOnPaper, messageAgent } from '@/modules/fleet/services/tools/talk';
import { Tool } from '@/modules/fleet/services/tools/tool';
import { AgentRole } from '@science/contracts/agents/domain';

const EVERY_AGENT = [messageAgent, addTask, takeTask, finishTask, dropTask, readFile, writeFile, listFiles];
const WORKER = [...EVERY_AGENT, finish];
const SEARCHER = [literatureSearch, resolvePaper, addPaper];

const TOOLS: Record<AgentRole, Tool[]> = {
    orchestrator: [...EVERY_AGENT, createAgent, assignTask, advanceStage, askResearcher],
    lead: [...WORKER, assignTask, askResearcher, literatureSearch],
    surveyor: [...WORKER, ...SEARCHER],
    novelty: [...WORKER, ...SEARCHER, addQuestion, askResearcher],
    methodologist: [...WORKER, ...SEARCHER],
    environment: [...WORKER, runCommand],
    experimenter: [...WORKER, runCommand],
    analyst: [...WORKER, runCommand],
    figures: [...WORKER, runCommand, compilePaper, askResearcher, commentOnPaper],
    writer: [...WORKER, ...SEARCHER, compilePaper, askResearcher],
    editor: [...WORKER, compilePaper, runCommand, commentOnPaper],
    reviewer: [...WORKER, literatureSearch, resolvePaper, commentOnPaper],
    citations: [...WORKER, ...SEARCHER, commentOnPaper, runCommand]
};

export const toolsOf = (role: AgentRole): Tool[] => TOOLS[role];
