export const siteConfig = {
  name: "Cursus",
  description: "Apprendre, pas à pas. Kubernetes, Wazuh et le DevSecOps, en français, sur de vrais environnements.",
  /** Parcours prévus mais pas encore rédigés (affichés comme « à venir ») */
  upcomingTracks: [
    { title: "Docker en pratique", tagline: "Images, réseaux, volumes, Compose", category: "Conteneurs", command: "docker build -t api:1.0 ." },
    { title: "CI/CD", tagline: "GitLab CI, GitHub Actions, ArgoCD", category: "Automatisation", command: "git push origin main" },
    { title: "DevSecOps", tagline: "Scan d'images, politiques, secrets, supply chain", category: "Sécurité", command: "trivy image api:1.0" },
    { title: "Infrastructure as Code", tagline: "Terraform, Ansible, Helm", category: "Infrastructure", command: "terraform plan" },
  ],
} as const;

/** Seuil de réussite par défaut d'un quiz (un quiz.yaml peut le changer avec `pass_ratio`). */
export { DEFAULT_PASS_RATIO as QUIZ_PASS_RATIO } from "@cursus/content/constants";
