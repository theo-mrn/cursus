export const siteConfig = {
  name: "DevOps Lab",
  description: "Ta plateforme perso pour apprendre Kubernetes et le DevSecOps, en français.",
  nav: [
    { href: "/", label: "Tableau de bord" },
    { href: "/parcours", label: "Parcours" },
    { href: "/glossaire", label: "Glossaire" },
  ],
  /** Parcours prévus mais pas encore rédigés (affichés comme « à venir ») */
  upcomingTracks: [
    { title: "Docker & conteneurs", tagline: "Images, réseaux, volumes, Compose" },
    { title: "CI/CD", tagline: "GitLab CI, GitHub Actions, ArgoCD" },
    { title: "DevSecOps", tagline: "Scan d'images, politiques, secrets, supply chain" },
    { title: "Infrastructure as Code", tagline: "Terraform, Ansible, Helm" },
  ],
} as const;

/** Un QCM est considéré comme réussi à partir de ce ratio */
export const QUIZ_PASS_RATIO = 0.7;
