import { settingsRowOf } from '@/modules/labs/services/settings';
import { templateOf, templates } from '@/modules/templates/services/catalogue';
import { PaperTemplate } from '@science/contracts/templates/domain';
import { TemplateErrors } from '@science/contracts/templates/errors';

const CATALOGUE_DEFAULT = templates.find((template) => template.isDefault)?.id ?? '';

const catalogued = (id: string): PaperTemplate => {
    const template = templateOf(id);
    if(template === undefined) throw TemplateErrors.NotFound();

    return template;
};

const defaultIdOf = async (labId: string): Promise<string> => (await settingsRowOf(labId)).defaultTemplateId ?? CATALOGUE_DEFAULT;

const withDefault = (template: PaperTemplate, defaultId: string): PaperTemplate => ({ ...template, isDefault: template.id === defaultId });

export const templatesOf = async (labId: string): Promise<PaperTemplate[]> => {
    const defaultId = await defaultIdOf(labId);

    return templates.map((template) => withDefault(template, defaultId));
};

export const templateFor = async (labId: string, id: string): Promise<PaperTemplate> => withDefault(catalogued(id), await defaultIdOf(labId));

export const makeDefault = async (labId: string, id: string): Promise<PaperTemplate> => {
    const template = catalogued(id);
    const row = await settingsRowOf(labId);
    row.defaultTemplateId = template.id;
    await row.save();

    return withDefault(template, template.id);
};
