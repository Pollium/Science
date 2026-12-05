import ProjectFile from '@/modules/projects/models/ProjectFile';
import ProjectImport from '@/modules/projects/models/ProjectImport';
import { archivedOf } from '@/modules/projects/services/archive';
import { layoutOf } from '@/modules/projects/services/layout';
import { findOrThrow } from '@pollium/readable/database/queries';
import { UploadedFile } from '@pollium/readable/http/params';
import { ImportedProject } from '@science/contracts/pipelines/domain';
import { ProjectUpload } from '@science/contracts/projects/domain';
import { ProjectErrors } from '@science/contracts/projects/errors';
import { IsNull } from 'typeorm';

const ARCHIVE_SUFFIX = /\.zip$/i;
const UNNAMED = 'Project';
const INSERT_CHUNK = 100;

const nameOf = (filename: string): string => {
    const name = filename.replace(ARCHIVE_SUFFIX, '').trim();

    return name === '' ? UNNAMED : name;
};

export default class ProjectService{
    async upload(labId: string, archive: UploadedFile): Promise<ProjectUpload>{
        const { mainFile, templateId, files } = layoutOf(await archivedOf(archive.buffer));
        const project = await ProjectImport.getRepository().manager.transaction(async (manager) => {
            const saved = await manager.save(ProjectImport.create({ labId, pipelineId: null, name: nameOf(archive.filename), mainFile, templateId }));
            for(let start = 0; start < files.length; start += INSERT_CHUNK){
                await manager.insert(ProjectFile, files.slice(start, start + INSERT_CHUNK).map(({ path, bytes }) => ProjectFile.create({ importId: saved.id, path, bytes })));
            }

            return saved;
        });

        return { id: project.id, name: project.name, mainFile, templateId, files: files.map((file) => file.path).sort() };
    }

    unclaimed(labId: string, projectId: string): Promise<ProjectImport>{
        return findOrThrow(ProjectImport, { id: projectId, labId, pipelineId: IsNull() }, ProjectErrors.NotFound);
    }

    async importedOf(project: ProjectImport): Promise<ImportedProject>{
        const files = await ProjectFile.find({ select: { path: true }, where: { importId: project.id }, order: { path: 'ASC' } });

        return { name: project.name, mainFile: project.mainFile, files: files.map((file) => file.path) };
    }

    async claim(projectId: string, pipelineId: string): Promise<boolean>{
        const { affected } = await ProjectImport.update({ id: projectId, pipelineId: IsNull() }, { pipelineId });

        return affected === 1;
    }

    async filesFor(pipelineId: string): Promise<ProjectFile[]>{
        const project = await ProjectImport.findOneByOrFail({ pipelineId });

        return ProjectFile.find({ where: { importId: project.id }, order: { path: 'ASC' } });
    }

    async release(pipelineId: string){
        const project = await ProjectImport.findOneByOrFail({ pipelineId });
        await ProjectFile.delete({ importId: project.id });
    }
}
