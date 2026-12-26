{{/* Le quota de chaque taille d'équipe (mêmes valeurs qu'au chapitre 30). */}}
{{- define "socle.quota" -}}
{{- $tailles := dict "s" (dict "cpu" "4" "mem" "8Gi" "pods" "20") "m" (dict "cpu" "8" "mem" "16Gi" "pods" "50") "l" (dict "cpu" "16" "mem" "32Gi" "pods" "100") -}}
{{- $q := get $tailles (toString .Values.taille) -}}
{{- if not $q -}}
{{- fail (printf "taille inconnue « %v » pour l'équipe %s : s, m ou l" .Values.taille .Values.nom) -}}
{{- end -}}
{{- toJson $q -}}
{{- end -}}
