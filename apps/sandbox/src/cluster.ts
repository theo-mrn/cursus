import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "./config.ts";
import { docker, execCapture, runScript } from "./docker.ts";
import { writeFile } from "./files.ts";

/**
 * Un vrai cluster kubeadm dans Docker : chaque nœud est un conteneur lancé depuis une
 * image de nœud du projet kind (systemd, containerd, kubelet, kubeadm, images du control
 * plane préchargées). Le control plane est donc visible comme sur un cluster classique :
 * Pods statiques kube-apiserver, etcd, kube-scheduler… dans kube-system.
 */

export const ADMIN_KUBECONFIG = "/etc/kubernetes/admin.conf";
const POD_SUBNET = "10.244.0.0/16";
const SERVICE_SUBNET = "10.96.0.0/16";
const KUBEADM_CONFIG = "/kind/kubeadm.conf";
const kubernetesVersion = config.nodeImage.split(":").pop()!;

/** Jeton d'amorçage kubeadm : [a-z0-9]{6}.[a-z0-9]{16}. */
export function bootstrapToken() {
  const part = (n: number) => randomBytes(n).toString("hex").slice(0, n);
  return `${part(6)}.${part(16)}`;
}

/** Conteneur d'un nœud : les options dont kubelet et containerd ont besoin dans Docker. */
export function nodeContainer(opts: { name: string; hostname: string; network: string; labels: Record<string, string> }) {
  return {
    name: opts.name,
    Hostname: opts.hostname,
    Image: config.nodeImage,
    Env: ["container=docker"],
    Labels: opts.labels,
    // /var dans un volume : containerd ne fonctionne pas sur un overlay imbriqué.
    Volumes: { "/var": {} },
    HostConfig: {
      Privileged: true, // requis pour faire tourner Kubernetes dans un conteneur
      SecurityOpt: ["seccomp=unconfined", "apparmor=unconfined"],
      Tmpfs: { "/tmp": "", "/run": "" },
      Binds: ["/lib/modules:/lib/modules:ro"],
      NetworkMode: opts.network,
    },
    // Le nom d'hôte (controlplane, node01…) est aussi son nom sur le réseau du lab.
    NetworkingConfig: { EndpointsConfig: { [opts.network]: { Aliases: [opts.hostname] } } },
  };
}

/** Attend que systemd ait démarré containerd dans le conteneur du nœud. */
export async function waitForNode(id: string) {
  for (let i = 0; i < 60; i++) {
    const res = await execCapture(id, ["systemctl", "is-active", "containerd"]).catch(() => null);
    if (res?.stdout.trim() === "active") return;
    await sleep(500);
  }
  throw new Error("Le nœud n'a pas démarré (containerd).");
}

const kubeletConfig = `apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd
failSwapOn: false
# Dans un conteneur, le disque est partagé avec l'hôte : pas d'éviction sur l'espace disque.
imageGCHighThresholdPercent: 100
evictionHard:
  nodefs.available: "0%"
  nodefs.inodesFree: "0%"
  imagefs.available: "0%"`;

/** kubeadm init sur le control plane, puis réseau des Pods (kindnet) et stockage local. */
export async function initControlPlane(id: string, token: string, { untaint }: { untaint: boolean }) {
  await writeFile(
    id,
    KUBEADM_CONFIG,
    `apiVersion: kubeadm.k8s.io/v1beta4
kind: ClusterConfiguration
kubernetesVersion: ${kubernetesVersion}
clusterName: cursus
controlPlaneEndpoint: controlplane:6443
apiServer:
  certSANs: [controlplane, localhost, 127.0.0.1]
networking:
  podSubnet: ${POD_SUBNET}
  serviceSubnet: ${SERVICE_SUBNET}
---
apiVersion: kubeadm.k8s.io/v1beta4
kind: InitConfiguration
bootstrapTokens:
  - token: ${token}
nodeRegistration:
  name: controlplane
  criSocket: unix:///run/containerd/containerd.sock
---
${kubeletConfig}
---
apiVersion: kubeproxy.config.k8s.io/v1alpha1
kind: KubeProxyConfiguration
conntrack:
  maxPerCore: 0
`,
  );
  const init = await runScript(id, `kubeadm init --config ${KUBEADM_CONFIG} --skip-phases=preflight --skip-token-print`, { timeoutMs: 180_000 });
  if (init.exitCode !== 0) throw new Error(`kubeadm init a échoué : ${lastLines(init.stderr || init.stdout)}`);

  const k = `kubectl --kubeconfig ${ADMIN_KUBECONFIG}`;
  const addons = await runScript(
    id,
    `sed 's#{{ .PodSubnet }}#${POD_SUBNET}#' /kind/manifests/default-cni.yaml | ${k} apply -f -
${k} apply -f /kind/manifests/default-storage.yaml
${untaint ? `${k} taint nodes controlplane node-role.kubernetes.io/control-plane-` : ""}`,
    { timeoutMs: 60_000 },
  );
  if (addons.exitCode !== 0) throw new Error(`Réseau ou stockage du cluster : ${lastLines(addons.stderr || addons.stdout)}`);
}

/** kubeadm join d'un worker. */
export async function joinWorker(id: string, node: string, token: string) {
  await writeFile(
    id,
    KUBEADM_CONFIG,
    `apiVersion: kubeadm.k8s.io/v1beta4
kind: JoinConfiguration
discovery:
  bootstrapToken:
    apiServerEndpoint: controlplane:6443
    token: ${token}
    unsafeSkipCAVerification: true
nodeRegistration:
  name: ${node}
  criSocket: unix:///run/containerd/containerd.sock
---
${kubeletConfig}
`,
  );
  const join = await runScript(id, `kubeadm join --config ${KUBEADM_CONFIG} --skip-phases=preflight`, { timeoutMs: 180_000 });
  if (join.exitCode !== 0) throw new Error(`kubeadm join (${node}) a échoué : ${lastLines(join.stderr || join.stdout)}`);
}

/**
 * Réseau des Pods immédiat. kindnet n'écrit la config CNI de chaque nœud qu'après avoir démarré
 * son moteur de NetworkPolicy (~30 s) : on écrit nous-mêmes la même config (selon le podCIDR du
 * nœud) et les routes entre nœuds. kindnet reprend ensuite la main avec un état identique.
 */
export async function bootstrapPodNetwork(controlPlaneId: string, nodes: { name: string; id: string }[]) {
  const info = await Promise.all(
    nodes.map(async (n) => {
      let cidr = "";
      for (let i = 0; i < 60 && !cidr; i++) {
        const res = await execCapture(controlPlaneId, ["kubectl", "--kubeconfig", ADMIN_KUBECONFIG, "get", "node", n.name, "-o", "jsonpath={.spec.podCIDR}"]).catch(() => null);
        cidr = res?.exitCode === 0 ? res.stdout.trim() : "";
        if (!cidr) await sleep(500);
      }
      if (!cidr) throw new Error(`Pas de plage d'adresses attribuée à ${n.name}.`);
      const inspect = await docker.getContainer(n.id).inspect();
      const ip = Object.values(inspect.NetworkSettings.Networks)[0]?.IPAddress;
      return { ...n, cidr, ip };
    }),
  );
  await Promise.all(
    info.map(async (n) => {
      const conflist = JSON.stringify({
        cniVersion: "0.3.1",
        name: "kindnet",
        plugins: [
          { type: "ptp", ipMasq: false, ipam: { type: "host-local", dataDir: "/run/cni-ipam-state", routes: [{ dst: "0.0.0.0/0" }], ranges: [[{ subnet: n.cidr }]] }, mtu: 1500 },
          { type: "portmap", capabilities: { portMappings: true } },
        ],
      });
      await writeFile(n.id, "/etc/cni/net.d/10-kindnet.conflist", conflist);
      const routes = info.filter((o) => o.name !== n.name).map((o) => `ip route replace ${o.cidr} via ${o.ip}`);
      if (routes.length) await runScript(n.id, routes.join("\n"), { timeoutMs: 10_000 });
    }),
  );
}

export async function readAdminKubeconfig(controlPlaneId: string) {
  const res = await execCapture(controlPlaneId, ["cat", ADMIN_KUBECONFIG]);
  if (res.exitCode !== 0 || !res.stdout.includes("server:")) throw new Error("kubeconfig du cluster introuvable.");
  return res.stdout;
}

const lastLines = (text: string) => text.trim().split("\n").slice(-3).join(" ").slice(0, 400);
