export interface Fixture{
    orchestrator: string;
    agents: [string, number, number][];
    pairs: [string, string][];
}

export const LARGE: Fixture = {
    orchestrator: 'Orchestrator',
    agents: [
        ['Orchestrator', 0, 1],
        ['Writer', 1, 0],
        ['Figures', 1, 1],
        ['Novelty', 2, 0],
        ['Methodologist', 3, 0],
        ['Editor', 4, 0],
        ['Reviewer', 4, 1],
        ['Citations', 4, 2],
        ['Surveyor 2', 5, 0],
        ['Surveyor 3', 5, 1],
        ['Surveyor 1', 5, 2],
        ['Experimenter', 6, 0],
        ['Environment', 6, 1],
        ['Analyst', 6, 2]
    ],
    pairs: [
        ['Orchestrator', 'Writer'],
        ['Orchestrator', 'Novelty'],
        ['Orchestrator', 'Methodologist'],
        ['Orchestrator', 'Editor'],
        ['Orchestrator', 'Citations'],
        ['Orchestrator', 'Experimenter'],
        ['Orchestrator', 'Environment'],
        ['Orchestrator', 'Analyst'],
        ['Writer', 'Novelty'],
        ['Writer', 'Methodologist'],
        ['Writer', 'Editor'],
        ['Writer', 'Citations'],
        ['Writer', 'Experimenter'],
        ['Writer', 'Environment'],
        ['Writer', 'Analyst'],
        ['Novelty', 'Methodologist'],
        ['Novelty', 'Surveyor 2'],
        ['Novelty', 'Surveyor 3'],
        ['Novelty', 'Surveyor 1'],
        ['Methodologist', 'Experimenter'],
        ['Methodologist', 'Environment'],
        ['Methodologist', 'Analyst'],
        ['Editor', 'Citations'],
        ['Editor', 'Experimenter'],
        ['Citations', 'Environment'],
        ['Experimenter', 'Environment'],
        ['Experimenter', 'Analyst'],
        ['Figures', 'Analyst']
    ]
};

export const COMPACT: Fixture = {
    orchestrator: 'Orchestrator',
    agents: [
        ['Orchestrator', 0, 1],
        ['Editor', 1, 0],
        ['Figures', 1, 1],
        ['Reviewer', 2, 0],
        ['Surveyor 2', 3, 0],
        ['Citations', 3, 1],
        ['Surveyor 1', 3, 2],
        ['Environment', 4, 0],
        ['Experimenter', 4, 1],
        ['Methodologist', 5, 0]
    ],
    pairs: [
        ['Orchestrator', 'Editor'],
        ['Orchestrator', 'Reviewer'],
        ['Orchestrator', 'Surveyor 2'],
        ['Orchestrator', 'Environment'],
        ['Orchestrator', 'Citations'],
        ['Orchestrator', 'Figures'],
        ['Orchestrator', 'Surveyor 1'],
        ['Orchestrator', 'Methodologist'],
        ['Orchestrator', 'Experimenter'],
        ['Editor', 'Reviewer'],
        ['Editor', 'Surveyor 2'],
        ['Editor', 'Citations'],
        ['Editor', 'Figures'],
        ['Editor', 'Experimenter'],
        ['Reviewer', 'Environment'],
        ['Reviewer', 'Surveyor 1'],
        ['Reviewer', 'Methodologist'],
        ['Surveyor 2', 'Methodologist'],
        ['Environment', 'Surveyor 1'],
        ['Environment', 'Methodologist'],
        ['Environment', 'Experimenter'],
        ['Surveyor 1', 'Methodologist'],
        ['Methodologist', 'Experimenter']
    ]
};
