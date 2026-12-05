import Lab from '@/modules/labs/models/Lab';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import { seedSample } from '@/modules/sample/services/sample';
import { JWTService } from '@pollium/readable/auth/sessions';
import { LabErrors } from '@science/contracts/labs/errors';
import { Me, SessionToken, SignInInput } from '@science/contracts/labs/domain';

const LAB_NAME = 'Research lab';

export default class LabService{
    async signIn(input: SignInInput): Promise<SessionToken>{
        if(process.env.SIGN_IN !== 'dev') throw LabErrors.SignInClosed();
        const email = input.email.trim().toLowerCase();
        const researcher = await Researcher.findOneBy({ email }) ?? await Researcher.create({ email, name: input.name.trim() }).save();
        await this.#labFor(researcher.id);

        return { token: new JWTService().sign(researcher.id) };
    }

    async labOf(researcherId: string): Promise<string>{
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

    async #labFor(researcherId: string): Promise<string>{
        const member = await Member.findOneBy({ researcherId });
        if(member !== null) return member.labId;
        const lab = await Lab.create({ name: LAB_NAME }).save();
        await Member.create({ labId: lab.id, researcherId, role: 'owner' }).save();
        if(process.env.SCIENCE_SAMPLE === 'true') await seedSample(lab.id);

        return lab.id;
    }
}
