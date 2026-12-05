export interface ProjectUpload{
    id: string;
    name: string;
    mainFile: string;
    files: string[];
    templateId: string | null;
}
