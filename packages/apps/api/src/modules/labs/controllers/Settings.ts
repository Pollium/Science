import { CurrentLab } from '@/modules/labs/services/current-lab';
import { settingsOf, updateGates } from '@/modules/labs/services/settings';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body } from '@pollium/readable/http/params';
import { LabGatesUpdate } from '@science/contracts/labs/domain';
import { labRoutes } from '@science/contracts/labs/routes';

export default class SettingsController extends AuthenticatedController{
    @Route(labRoutes.settings)
    read(@CurrentLab() labId: string){
        return settingsOf(labId);
    }

    @Route(labRoutes.updateSettings)
    update(@CurrentLab() labId: string, @Body() change: LabGatesUpdate){
        return updateGates(labId, change);
    }
}
