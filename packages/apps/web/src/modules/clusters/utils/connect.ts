import { ClusterOs } from '@science/contracts/clusters/domain';

export const detectOs = (): ClusterOs => {
    const agent = navigator.userAgent.toLowerCase();
    if(agent.includes('windows')) return 'windows';
    if(agent.includes('mac')) return 'macos';

    return 'linux';
};

export const OS_LABEL: Record<ClusterOs, string> = {
    linux: 'Linux',
    macos: 'macOS',
    windows: 'Windows'
};

export const OS_STEPS: Record<ClusterOs, string> = {
    linux: 'Run it in a terminal on the server or workstation. It installs the Science runner as a systemd service, uses Docker or Podman if one is there and installs Docker if not.',
    macos: 'Run it in Terminal. It installs the runner as a launchd agent and uses Docker Desktop, OrbStack or Colima, whichever you have, installing Colima if there is none.',
    windows: 'Run it in PowerShell. It installs the runner as a Windows service and runs the Ubuntu containers through WSL 2 and Docker Desktop, installing them if needed.'
};
