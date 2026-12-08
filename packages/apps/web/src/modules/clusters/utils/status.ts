import { StatusTone } from '@/shared/components/StatusText';
import { ClusterStatus } from '@science/contracts/clusters/domain';

export const STATUS_TONE: Record<ClusterStatus, StatusTone> = { online: 'live', busy: 'wait', offline: 'idle' };

export const STATUS_WORD: Record<ClusterStatus, string> = { online: 'Online', busy: 'Busy', offline: 'Offline' };
