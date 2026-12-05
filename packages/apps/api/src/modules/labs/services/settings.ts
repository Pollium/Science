import Lab from '@/modules/labs/models/Lab';
import LabSettings from '@/modules/labs/models/LabSettings';
import Member from '@/modules/labs/models/Member';
import { LabGates, LabGatesUpdate, LabSettings as SettingsView } from '@science/contracts/labs/domain';

const DEFAULT_GATES: LabGates = { blocksProse: true, blocksFigures: true, signsBundle: true };

export const settingsRowOf = async (labId: string): Promise<LabSettings> => await LabSettings.findOneBy({ labId }) ?? LabSettings.create({ labId, ...DEFAULT_GATES, defaultTemplateId: null });

export const gatesOf = async (labId: string): Promise<LabGates> => {
    const { blocksProse, blocksFigures, signsBundle } = await settingsRowOf(labId);

    return { blocksProse, blocksFigures, signsBundle };
};

export const settingsOf = async (labId: string): Promise<SettingsView> => {
    const [lab, members, gates] = await Promise.all([Lab.findOneByOrFail({ id: labId }), Member.countBy({ labId }), gatesOf(labId)]);

    return { name: lab.name, members, ...gates };
};

export const updateGates = async (labId: string, change: LabGatesUpdate): Promise<SettingsView> => {
    const row = await settingsRowOf(labId);
    Object.assign(row, change);
    await row.save();

    return settingsOf(labId);
};
