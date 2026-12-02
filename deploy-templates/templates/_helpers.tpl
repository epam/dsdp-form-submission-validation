{{- define "form-submission-validation.name" }}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "form-submission-validation.chart" }}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "form-submission-validation.labels" }}
helm.sh/chart: {{ include "form-submission-validation.chart" . }}
{{ include "form-submission-validation.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- define "form-submission-validation.selectorLabels" }}
app.kubernetes.io/name: {{ include "form-submission-validation.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "form-submission-validation.serviceAccountName" }}
{{- if .Values.serviceAccount.create }}
{{- default (include "form-submission-validation.name" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{- define "keycloak.urlPrefix" }}
{{- printf "%s%s%s" .Values.keycloak.url "/realms/" .Release.Namespace }}
{{- end }}

{{- define "issuer.mygov-biz" }}
{{- printf "%s-%s" (include "keycloak.urlPrefix" .) (index .Values.keycloak.realms "mygov-biz") }}
{{- end }}

{{- define "jwksUri.mygov-biz" }}
{{- printf "%s-%s%s" (include "keycloak.urlPrefix" .) (index .Values.keycloak.realms "mygov-biz") .Values.keycloak.certificatesEndpoint }}
{{- end }}


{{- define "issuer.officer-portal" }}
{{- printf "%s-%s" (include "keycloak.urlPrefix" .) (index .Values.keycloak.realms "officer-portal") }}
{{- end }}

{{- define "jwksUri.officer-portal" }}
{{- printf "%s-%s%s" (include "keycloak.urlPrefix" .) (index .Values.keycloak.realms "officer-portal") .Values.keycloak.certificatesEndpoint }}
{{- end }}

{{- define "form-submission-validation.istioResources" }}
{{- if .Values.istio.sidecar.resources.limits.cpu }}
sidecar.istio.io/proxyCPULimit: {{ .Values.istio.sidecar.resources.limits.cpu | quote }}
{{- end }}
{{- if .Values.istio.sidecar.resources.limits.memory }}
sidecar.istio.io/proxyMemoryLimit: {{ .Values.istio.sidecar.resources.limits.memory | quote }}
{{- end }}
{{- if .Values.istio.sidecar.resources.requests.cpu }}
sidecar.istio.io/proxyCPU: {{ .Values.istio.sidecar.resources.requests.cpu | quote }}
{{- end }}
{{- if .Values.istio.sidecar.resources.requests.memory }}
sidecar.istio.io/proxyMemory: {{ .Values.istio.sidecar.resources.requests.memory | quote }}
{{- end }}
{{- end }}
