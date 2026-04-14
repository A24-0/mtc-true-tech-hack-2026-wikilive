package com.project.MTShack.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.project.MTShack.api.dto.PageTemplateUpsertRequest;
import com.project.MTShack.api.dto.TemplateInstantiateRequest;
import com.project.MTShack.domain.entity.AuditLog;
import com.project.MTShack.domain.entity.PageVersion;
import com.project.MTShack.domain.entity.User;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class PageTemplateIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void createTemplatePersistsTemplateAndAuditLog() throws Exception {
        User user = createUser();
        PageTemplateUpsertRequest request = new PageTemplateUpsertRequest(
            "Sprint Template",
            "Reusable sprint page",
            templateSnapshot(),
            true
        );

        MvcResult result = mockMvc.perform(
                post("/api/templates")
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Sprint Template"))
            .andExpect(jsonPath("$.isActive").value(true))
            .andReturn();

        UUID templateId = UUID.fromString(readJson(result).get("id").asText());
        assertThat(pageRepository.findAll()).isEmpty();
        assertThat(pageTemplateRepository.findById(templateId)).isPresent();
        assertThat(auditLogRepository.findByUser_IdOrderByOccurredAtDesc(user.getId()))
            .extracting(AuditLog::getAction)
            .contains("template.create");
        assertThat(readJson(result).get("snapshotData").get("blocks")).hasSize(2);
        assertThat(templateId).isNotNull();
    }

    @Test
    void instantiateTemplateCreatesPageBlocksAndVersion() throws Exception {
        User user = createUser();

        UUID templateId = UUID.fromString(readJson(
            mockMvc.perform(
                    post("/api/templates")
                        .header(AUTHORIZATION, bearerToken(user))
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PageTemplateUpsertRequest(
                            "Project Template",
                            null,
                            templateSnapshot(),
                            true
                        )))
                )
                .andExpect(status().isCreated())
                .andReturn()
        ).get("id").asText());

        MvcResult instantiateResult = mockMvc.perform(
                post("/api/templates/{id}/instantiate", templateId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new TemplateInstantiateRequest("Instantiated Page", null)))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Instantiated Page"))
            .andExpect(jsonPath("$.createdFromTemplateId").value(templateId.toString()))
            .andExpect(jsonPath("$.blocks.length()").value(2))
            .andExpect(jsonPath("$.blocks[0].blockType").value("heading"))
            .andExpect(jsonPath("$.blocks[1].parentBlockId").exists())
            .andReturn();

        UUID pageId = UUID.fromString(readJson(instantiateResult).get("id").asText());
        List<PageVersion> versions = pageVersionRepository.findByPage_IdOrderByVersionNoDesc(pageId);
        assertThat(versions).hasSize(1);
        assertThat(versions.get(0).getCreatedBy().getId()).isEqualTo(user.getId());
    }

    @Test
    void rejectInstantiateForInactiveTemplate() throws Exception {
        User user = createUser();

        UUID templateId = UUID.fromString(readJson(
            mockMvc.perform(
                    post("/api/templates")
                        .header(AUTHORIZATION, bearerToken(user))
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PageTemplateUpsertRequest(
                            "Inactive Template",
                            null,
                            templateSnapshot(),
                            false
                        )))
                )
                .andExpect(status().isCreated())
                .andReturn()
        ).get("id").asText());

        mockMvc.perform(
                post("/api/templates/{id}/instantiate", templateId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new TemplateInstantiateRequest(null, null)))
            )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Template is inactive and cannot be instantiated: " + templateId));
    }

    private ObjectNode templateSnapshot() {
        ObjectNode root = objectMapper.createObjectNode();
        root.put("title", "Template Title");
        root.put("currentRevision", 4);

        UUID parentId = UUID.randomUUID();
        UUID childId = UUID.randomUUID();

        ArrayNode blocks = root.putArray("blocks");
        ObjectNode parentBlock = objectMapper.createObjectNode();
        parentBlock.put("id", parentId.toString());
        parentBlock.put("blockType", "heading");
        parentBlock.set("content", contentNode("Heading from template"));
        parentBlock.put("position", 10);
        blocks.add(parentBlock);

        ObjectNode childBlock = objectMapper.createObjectNode();
        childBlock.put("id", childId.toString());
        childBlock.put("parentBlockId", parentId.toString());
        childBlock.put("blockType", "paragraph");
        childBlock.set("content", contentNode("Body from template"));
        childBlock.put("position", 20);
        blocks.add(childBlock);

        return root;
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
