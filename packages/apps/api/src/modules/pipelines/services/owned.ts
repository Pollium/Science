import Pipeline from '@/modules/pipelines/models/Pipeline';
import { findOrThrow } from '@pollium/readable/database/queries';
import { PipelineErrors } from '@science/contracts/pipelines/errors';

export const ownedPipeline = (labId: string, pipelineId: string): Promise<Pipeline> => findOrThrow(Pipeline, { id: pipelineId, labId }, PipelineErrors.NotFound);

export const pipelineModel = (pipelineId: string): Promise<Pipeline> => findOrThrow(Pipeline, { id: pipelineId }, PipelineErrors.NotFound);
