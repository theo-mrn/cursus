# plateforme

Le dépôt de l'équipe plateforme. **Tout ce qui est ici est appliqué par Argo CD** ; rien ne se fait à la main.

| Dossier | Contenu | Appliqué par |
| --- | --- | --- |
| `argocd/` | les AppProjects et les objets Argo CD de la plateforme | l'Application racine `plateforme` (à créer, une seule fois, à la main) |
| `politiques/` | les règles d'admission (ValidatingAdmissionPolicy) | l'Application `politiques` |
| `socle/` | le chart Helm du socle d'une équipe : namespace, quota, LimitRange… | une Application par équipe (à générer) |
| `equipes/<nom>/equipe.yaml` | une équipe : son nom et sa taille (`s`, `m` ou `l`) | lu par le générateur des Applications du socle |

Accueillir une équipe = un commit qui ajoute `equipes/<nom>/equipe.yaml`. La faire partir = un commit qui le retire.

Dépôt distant : http://node01:30300/cursus/plateforme (Gitea, utilisateur cursus).
Depuis le cluster : http://gitea-http.gitea.svc:3000/cursus/plateforme.git
