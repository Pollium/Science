import { ImportedProject } from '../pipelines/domain';

export interface ProjectUpload extends ImportedProject{
    id: string;
    templateId: string | null;
}
