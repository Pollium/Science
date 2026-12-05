import { isOmniSignIn } from '@/modules/iam/services/omni';
import Lab from '@/modules/labs/models/Lab';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import { admissions } from '@/modules/labs/services/admissions';
import { LAB_NAME, seedOpenedLab } from '@/modules/labs/services/opening';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { JWTService } from '@pollium/readable/auth/sessions';
import { LabErrors } from '@science/contracts/labs/errors';
import { Me, SessionToken, SignInInput } from '@science/contracts/labs/domain';
import { Not } from 'typeorm';

export default class LabService{
    async signIn(input: SignInInput): Promise<SessionToken>{
        if(process.env.SIGN_IN !== 'dev') throw LabErrors.SignInClosed();
        const email = input.email.trim().toLowerCase();
        const researcher = await Researcher.findOneBy({ email }) ?? await Researcher.create({ email, name: input.name.trim() }).save();
        await this.#labFor(researcher.id);

        return { token: new JWTService().sign(researcher.id) };
    }

    async labOf(researcherId: string): Promise<string>{
        if(isOmniSignIn()) return admissions.of(researcherId);
        const member = await Member.findOneBy({ researcherId });
        if(member === null) throw LabErrors.NoLab();

        return member.labId;
    }

    async me(researcherId: string): Promise<Me>{
        const researcher = await Researcher.findOneByOrFail({ id: researcherId });
        const lab = await Lab.findOneByOrFail({ id: await this.labOf(researcherId) });

        return {
            researcher: { id: researcher.id, name: researcher.name, email: researcher.email },
            lab: { id: lab.id, name: lab.name }
        };
    }

    async remove(researcherId: string): Promise<void>{
        const memberships = await Member.findBy({ researcherId });
        for(const { labId } of memberships){
            if(!await Member.existsBy({ labId, researcherId: Not(researcherId) })) await this.#close(labId);
        }
        await Researcher.delete({ id: researcherId });
    }

    async #close(labId: string): Promise<void>{
        const pipelines = new PipelineService();
        for(const pipeline of await pipelines.list(labId)) await pipelines.remove(labId, pipeline.id);
        await Lab.delete({ id: labId });
    }

    async #labFor(researcherId: string): Promise<string>{
        const member = await Member.findOneBy({ researcherId });
        if(member !== null) return member.labId;
        const lab = await Lab.create({ name: LAB_NAME }).save();
        await Member.create({ labId: lab.id, researcherId, role: 'owner' }).save();
        await seedOpenedLab(lab.id);

        return lab.id;
    }
}
