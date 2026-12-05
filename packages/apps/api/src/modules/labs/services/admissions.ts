import OmniDirectory from '@/modules/iam/services/directory';
import { omniRole } from '@/modules/iam/services/omni';
import Lab from '@/modules/labs/models/Lab';
import Member, { MemberRole } from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import { LAB_NAME, seedOpenedLab } from '@/modules/labs/services/opening';
import { AuthError } from '@pollium/readable/app/errors';
import { isUniqueViolation } from '@pollium/readable/database/queries';
import { createOrgContext } from '@pollium/readable/http/org-context';
import { OmniMember, OmniUser } from '@science/contracts/iam/domain';
import { IamErrors } from '@science/contracts/iam/errors';
import { In } from 'typeorm';

interface LabKey{
    id: string;
    name: string;
}

interface Place{
    lab: LabKey;
    roster: OmniMember[];
}

const ADMISSION_TTL_MS = 30_000;
const OMNI_ADMIN = 'admin';

const roleOf = ({ role }: OmniMember): MemberRole => role === OMNI_ADMIN ? 'owner' : 'researcher';

const inserted = async (insert: () => Promise<unknown>): Promise<boolean> => {
    try{
        await insert();

        return true;
    }catch(cause: unknown){
        if(isUniqueViolation(cause)) return false;
        throw cause;
    }
};

class Admission{
    #directory = new OmniDirectory();

    async labOf(researcherId: string): Promise<string>{
        const user = await this.#directory.user(researcherId);
        if(user === null) throw AuthError.Unauthorized();
        const role = omniRole();
        if(role !== null && !user.roles.includes(role)) throw IamErrors.MissingRole();
        await this.#keep(user);
        const { lab, roster } = await this.#placeOf(user);
        await this.#open(lab);
        await this.#seat(lab.id, roster);

        return lab.id;
    }

    async #keep({ id, fullName, email }: OmniUser): Promise<void>{
        const profile = { name: fullName, email: email.toLowerCase() };
        const researcher = await Researcher.findOneBy({ id });
        if(researcher === null) await inserted(() => Researcher.insert(Researcher.create({ id, ...profile })));
        if(researcher !== null && (researcher.name !== profile.name || researcher.email !== profile.email)) await Researcher.update({ id }, profile);
    }

    async #placeOf({ id, activeOrgId }: OmniUser): Promise<Place>{
        const own: Place = { lab: { id, name: LAB_NAME }, roster: [{ userId: id, role: OMNI_ADMIN }] };
        if(activeOrgId === null) return own;
        const organization = await this.#directory.organization(activeOrgId);
        if(organization === null || organization.isDefault) return own;
        const roster = await this.#directory.members(organization.id);

        return roster.some((member) => member.userId === id) ? { lab: { id: organization.id, name: organization.name }, roster } : own;
    }

    async #open({ id, name }: LabKey): Promise<void>{
        const lab = await Lab.findOneBy({ id });
        if(lab === null && await inserted(() => Lab.insert(Lab.create({ id, name })))) await seedOpenedLab(id);
        if(lab !== null && lab.name !== name) await Lab.update({ id }, { name });
    }

    async #seat(labId: string, roster: OmniMember[]): Promise<void>{
        const ids = roster.map((member) => member.userId);
        const [members, researchers] = await Promise.all([Member.findBy({ labId }), Researcher.findBy({ id: In(ids) })]);
        const left = members.filter((member) => !ids.includes(member.researcherId));
        if(left.length > 0) await Member.delete({ id: In(left.map((member) => member.id)) });
        const known = new Set(researchers.map((researcher) => researcher.id));
        const seats = new Map(members.map((member) => [member.researcherId, member]));
        for(const member of roster.filter((entry) => known.has(entry.userId))) await this.#sit(labId, member, seats.get(member.userId));
    }

    async #sit(labId: string, member: OmniMember, seat: Member | undefined): Promise<void>{
        const role = roleOf(member);
        if(seat === undefined) await inserted(() => Member.insert(Member.create({ labId, researcherId: member.userId, role })));
        if(seat !== undefined && seat.role !== role) await Member.update({ id: seat.id }, { role });
    }
}

export const admissions = createOrgContext((researcherId) => new Admission().labOf(researcherId), ADMISSION_TTL_MS);
