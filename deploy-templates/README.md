# form-submission-validation

![Version: 1.8.0](https://img.shields.io/badge/Version-1.8.0-informational?style=flat-square) ![Type: application](https://img.shields.io/badge/Type-application-informational?style=flat-square) ![AppVersion: 1.8.0](https://img.shields.io/badge/AppVersion-1.8.0-informational?style=flat-square)

A Helm chart for Kubernetes

**Homepage:** <https://gerrit.mdtu-ddm-edp-cicd/mdtu-ddm/low-code-platform/platform/backend/applications/form-submission-validation>

## Maintainers

| Name | Email | Url |
| ---- | ------ | --- |
| DEV Team |  |  |

## Source Code

* <https://gerrit.mdtu-ddm-edp-cicd/mdtu-ddm/low-code-platform/platform/backend/applications/form-submission-validation>

## Values

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| container.envVars | object | `{}` |  |
| container.livenessProbe | string | `"tcpSocket:\n  port: http\n"` |  |
| container.port | int | `8080` |  |
| container.readinessProbe | string | `"tcpSocket:\n  port: http\ntimeoutSeconds: 1\nperiodSeconds: 10\nsuccessThreshold: 1\nfailureThreshold: 30\n"` |  |
| container.resources.limits | object | `{}` |  |
| container.resources.requests | object | `{}` |  |
| container.securityContext | object | `{}` |  |
| dnsPolicy | string | `"ClusterFirst"` |  |
| environmentJs.dataFactoryUrl | string | `"http://registry-rest-api:8080"` |  |
| environmentJs.formSchemaProviderUrl | string | `"http://form-schema-provider:8080"` |  |
| global.deploymentStrategy | string | `"Recreate"` |  |
| global.imagePullSecrets | list | `[]` |  |
| global.language | string | `"en"` |  |
| global.supportedLanguages[0] | string | `"en"` |  |
| hpa.enabled | bool | `false` |  |
| hpa.maxReplicas | int | `3` |  |
| hpa.minReplicas | int | `1` |  |
| image.pullPolicy | string | `"IfNotPresent"` |  |
| image.pullSecrets[0] | string | `"regcred"` |  |
| image.repository | string | `"form-submission-validation"` |  |
| image.tag | string | `"latest"` |  |
| istio.sidecar.enabled | bool | `true` |  |
| istio.sidecar.requestsLimitsEnabled | bool | `true` |  |
| istio.sidecar.resources.limits | object | `{}` |  |
| istio.sidecar.resources.requests | object | `{}` |  |
| nodeSelector | object | `{}` |  |
| podSecurityContext | object | `{}` |  |
| replicas | int | `1` |  |
| schedulerName | string | `"default-scheduler"` |  |
| service.port | int | `8080` |  |
| serviceAccount.create | bool | `true` |  |
| terminationGracePeriodSeconds | int | `30` |  |