import ClusterService from '@/modules/clusters/services/clusters';
import ConnectService from '@/modules/clusters/services/connect';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { RenameClusterInput } from '@science/contracts/clusters/domain';
import { clusterRoutes } from '@science/contracts/clusters/routes';

export default class ClusterController extends AuthenticatedController{
    #clusters = new ClusterService();
    #connect = new ConnectService();

    @Route(clusterRoutes.list)
    list(@CurrentLab() labId: string){
        return this.#clusters.list(labId);
    }

    @Route(clusterRoutes.read)
    read(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#clusters.read(labId, id);
    }

    @Route(clusterRoutes.rename)
    rename(@CurrentLab() labId: string, @IdParam('id') id: string, @Body() input: RenameClusterInput){
        return this.#clusters.rename(labId, id, input);
    }

    @Route(clusterRoutes.remove)
    remove(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#clusters.remove(labId, id);
    }

    @Route(clusterRoutes.connect)
    @Status(201)
    connect(@CurrentLab() labId: string){
        return this.#connect.issue(labId);
    }

    @Route(clusterRoutes.connection)
    connection(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#connect.state(labId, id);
    }
}
