# form-submission-validation

![Version: 1.8.0](https://img.shields.io/badge/Version-1.8.0-informational?style=flat-square) ![Type: application](https://img.shields.io/badge/Type-application-informational?style=flat-square) ![AppVersion: 1.8.0](https://img.shields.io/badge/AppVersion-1.8.0-informational?style=flat-square)

A Helm chart for Kubernetes

**Homepage:** <https://github.com/epam/dsdp-form-submission-validation>

## Maintainers

| Name | Email | Url |
| ---- | ------ | --- |
| DEV Team |  |  |

## Source Code

* <https://github.com/epam/dsdp-form-submission-validation>

## Values

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| container.envVars.WORKER_MAX_POOL_SIZE | string | `"1"` |  |
| container.envVars.WORKER_MAX_QUEUE_SIZE | string | `"100"` |  |
| container.envVars.WORKER_MIN_POOL_SIZE | string | `"1"` |  |
| container.livenessProbe | string | `"tcpSocket:\n  port: http\n"` |  |
| container.port | int | `8080` |  |
| container.readinessProbe | string | `"tcpSocket:\n  port: http\ntimeoutSeconds: 1\nperiodSeconds: 10\nsuccessThreshold: 1\nfailureThreshold: 30\n"` |  |
| container.resources.limits | object | `{}` |  |
| container.resources.requests | object | `{}` |  |
| container.securityContext | object | `{}` |  |
| dnsPolicy | string | `"ClusterFirst"` |  |
| environmentJs.dataFactoryUrl | string | `"http://registry-rest-api:8080"` |  |
| environmentJs.formSchemaProviderUrl | string | `"http://form-schema-provider:8080"` |  |
| extraTrafficExcludeOutboundPorts | string | `""` |  |
| global.deploymentStrategy | string | `"Recreate"` |  |
| global.drdp.enabled | bool | `false` |  |
| global.imagePullSecrets | list | `[]` |  |
| global.language | string | `"en"` |  |
| global.supportedLanguages[0] | string | `"en"` |  |
| hpa.enabled | bool | `false` |  |
| hpa.maxReplicas | int | `3` |  |
| hpa.minReplicas | int | `1` |  |
| image.digest | string | `""` |  |
| image.pullPolicy | string | `"IfNotPresent"` |  |
| image.pullSecrets[0] | string | `"regcred"` |  |
| image.repository | string | `"form-submission-validation"` |  |
| image.tag | string | `"latest"` |  |
| istio.sidecar.enabled | bool | `true` |  |
| istio.sidecar.requestsLimitsEnabled | bool | `true` |  |
| istio.sidecar.resources.limits | object | `{}` |  |
| istio.sidecar.resources.requests | object | `{}` |  |
| keycloak.certificatesEndpoint | string | `"/protocol/openid-connect/certs"` |  |
| keycloak.realms.mygov-biz | string | `"mygov-biz-portal"` |  |
| keycloak.realms.officer-portal | string | `"officer-portal"` |  |
| keycloak.url | string | `""` |  |
| networkPolicy.enabled | bool | `true` |  |
| networkPolicy.extraIngressFrom | list | `[]` |  |
| networkPolicy.ingressFrom[0].podSelector.matchLabels."app.kubernetes.io/name" | string | `"digital-document-service"` |  |
| networkPolicy.ingressFrom[1].podSelector.matchLabels."app.kubernetes.io/name" | string | `"user-process-management"` |  |
| nodeSelector | object | `{}` |  |
| podAnnotations | object | `{}` |  |
| podSecurityContext | object | `{}` |  |
| replicas | int | `1` |  |
| schedulerName | string | `"default-scheduler"` |  |
| service.port | int | `8080` |  |
| serviceAccount.create | bool | `true` |  |
| serviceMonitor.enabled | bool | `false` |  |
| serviceMonitor.interval | string | `"15s"` |  |
| serviceMonitor.scrapePath | string | `"/metrics"` |  |
| terminationGracePeriodSeconds | int | `30` |  |