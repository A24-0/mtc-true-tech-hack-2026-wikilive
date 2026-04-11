package com.project.MTShack.audit;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.project.MTShack.service.AuditLoggingService;
import jakarta.servlet.http.HttpServletRequest;
import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.servlet.HandlerMapping;

@Aspect
@Component
public class AuditAspect {

    private static final Logger log = LoggerFactory.getLogger(AuditAspect.class);

    private final AuditLoggingService auditLoggingService;
    private final ObjectMapper objectMapper;

    public AuditAspect(AuditLoggingService auditLoggingService, ObjectMapper objectMapper) {
        this.auditLoggingService = auditLoggingService;
        this.objectMapper = objectMapper;
    }

    @Around("within(com.project.MTShack.api.controller..*)")
    public Object auditMutation(ProceedingJoinPoint joinPoint) throws Throwable {
        Object result = joinPoint.proceed();

        HttpServletRequest request = currentRequest().orElse(null);
        if (request == null) {
            return result;
        }

        AuditDescriptor descriptor = resolveDescriptor(request);
        if (descriptor == null) {
            return result;
        }

        try {
            JsonNode payload = extractPayload(joinPoint);
            UUID referenceId = resolveReferenceId(descriptor, request, result);

            if (referenceId != null) {
                auditLoggingService.logMutation(descriptor.action(), descriptor.referenceType(), referenceId, payload, null);
            }
        } catch (Exception exception) {
            log.warn("Audit logging failed for request {} {}: {}", request.getMethod(), request.getRequestURI(), exception.getMessage());
        }

        return result;
    }

    private Optional<HttpServletRequest> currentRequest() {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes instanceof ServletRequestAttributes servletRequestAttributes) {
            return Optional.of(servletRequestAttributes.getRequest());
        }
        return Optional.empty();
    }

    private AuditDescriptor resolveDescriptor(HttpServletRequest request) {
        String method = request.getMethod();
        String path = request.getRequestURI().substring(request.getContextPath().length());

        if ("POST".equals(method) && "/api/pages".equals(path)) {
            return new AuditDescriptor("page.create", "page", null, true);
        }
        if ("POST".equals(method) && "/api/templates".equals(path)) {
            return new AuditDescriptor("template.create", "template", null, true);
        }
        if ("PUT".equals(method) && path.matches("^/api/pages/[^/]+$")) {
            return new AuditDescriptor("page.update", "page", "id", false);
        }
        if ("PUT".equals(method) && path.matches("^/api/templates/[^/]+$")) {
            return new AuditDescriptor("template.update", "template", "id", false);
        }
        if ("DELETE".equals(method) && path.matches("^/api/pages/[^/]+$")) {
            return new AuditDescriptor("page.delete", "page", "id", false);
        }
        if ("DELETE".equals(method) && path.matches("^/api/templates/[^/]+$")) {
            return new AuditDescriptor("template.delete", "template", "id", false);
        }
        if ("PATCH".equals(method) && path.matches("^/api/pages/[^/]+/autosave$")) {
            return new AuditDescriptor("page.autosave", "page", "id", false);
        }
        if ("POST".equals(method) && path.matches("^/api/pages/[^/]+/blocks$")) {
            return new AuditDescriptor("block.create", "block", null, true);
        }
        if ("PUT".equals(method) && path.matches("^/api/blocks/[^/]+$")) {
            return new AuditDescriptor("block.update", "block", "id", false);
        }
        if ("DELETE".equals(method) && path.matches("^/api/blocks/[^/]+$")) {
            return new AuditDescriptor("block.delete", "block", "id", false);
        }
        if ("PATCH".equals(method) && path.matches("^/api/pages/[^/]+/blocks/reorder$")) {
            return new AuditDescriptor("block.reorder", "page", "pageId", false);
        }
        if ("POST".equals(method) && path.matches("^/api/pages/[^/]+/versions/[^/]+/restore$")) {
            return new AuditDescriptor("version.restore", "page_version", "versionId", false);
        }
        if ("POST".equals(method) && path.matches("^/api/templates/[^/]+/instantiate$")) {
            return new AuditDescriptor("page.create", "page", null, true);
        }

        return null;
    }

    @SuppressWarnings("unchecked")
    private UUID resolveReferenceId(AuditDescriptor descriptor, HttpServletRequest request, Object result) {
        if (descriptor.fromResponseBody()) {
            JsonNode responseNode = objectMapper.valueToTree(unwrapBody(result));
            JsonNode idNode = responseNode.get("id");
            if (idNode == null || idNode.isNull()) {
                return null;
            }
            return UUID.fromString(idNode.asText());
        }

        Map<String, String> variables = (Map<String, String>) request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        if (variables == null) {
            return null;
        }

        String rawValue = variables.get(descriptor.referencePathVariable());
        if (rawValue == null || rawValue.isBlank()) {
            return null;
        }

        return UUID.fromString(rawValue);
    }

    private JsonNode extractPayload(ProceedingJoinPoint joinPoint) {
        Method method = ((MethodSignature) joinPoint.getSignature()).getMethod();
        Annotation[][] parameterAnnotations = method.getParameterAnnotations();
        Object[] arguments = joinPoint.getArgs();

        for (int index = 0; index < parameterAnnotations.length; index++) {
            for (Annotation annotation : parameterAnnotations[index]) {
                if (annotation.annotationType() == RequestBody.class) {
                    Object argument = arguments[index];
                    return argument != null ? objectMapper.valueToTree(argument) : JsonNodeFactory.instance.objectNode();
                }
            }
        }

        return JsonNodeFactory.instance.objectNode();
    }

    private Object unwrapBody(Object result) {
        if (result instanceof ResponseEntity<?> responseEntity) {
            return responseEntity.getBody();
        }
        return result;
    }

    private record AuditDescriptor(String action, String referenceType, String referencePathVariable, boolean fromResponseBody) {
    }
}
