import { runScript } from "./docker.ts";
import type { LabDefinition } from "./labs.ts";

/**
 * Instantané en lecture seule de l'environnement d'un lab, pour l'assistant IA.
 * Listes fixes de commandes : aucune commande ne vient du client.
 */
const COMMANDS: Record<LabDefinition["environment"], string[]> = {
  kubernetes: [
    "kubectl get nodes -o wide",
    "kubectl get all -A -o wide",
    "kubectl get events -A --sort-by=.lastTimestamp 2>/dev/null | tail -n 25",
  ],
  wazuh: [
    "curl https://indexer:9200/_cluster/health?pretty",
    "curl 'https://indexer:9200/_cat/indices/wazuh-events-*,wazuh-findings-*?v&h=index,docs.count&s=index'",
    `curl 'https://indexer:9200/wazuh-findings-*/_search?size=10&sort=@timestamp:desc' | jq -c '.hits.hits[]._source | {"@timestamp", rule: .wazuh.rule.title, agent: .wazuh.agent.name}'`,
  ],
};

const MAX_OUTPUT = 6000;

export async function environmentSnapshot(workspaceId: string, environment: LabDefinition["environment"]) {
  return Promise.all(
    COMMANDS[environment].map(async (cmd) => {
      const res = await runScript(workspaceId, cmd, { timeoutMs: 10_000, strictMode: false });
      let output = (res.stdout || res.stderr).trimEnd();
      if (output.length > MAX_OUTPUT) output = `${output.slice(0, MAX_OUTPUT)}\n… (tronqué)`;
      return { cmd, output };
    }),
  );
}
