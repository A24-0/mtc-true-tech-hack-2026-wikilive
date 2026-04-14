package com.project.MTShack.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.BlockUpsertRequest;
import com.project.MTShack.api.dto.PageUpsertRequest;
import com.project.MTShack.domain.entity.AuditLog;
import com.project.MTShack.domain.entity.PageVersion;
import com.project.MTShack.domain.entity.User;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class VersioningAndAuditIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void creatingPageAndMutatingBlocksCreatesPageVersions() throws Exception {
        User user = createUser();

        MvcResult createPageResult = mockMvc.perform(
                post("/api/pages")
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Versioned page", null, null)))
            )
            .andExpect(status().isCreated())
            .andReturn();

        UUID pageId = UUID.fromString(readJson(createPageResult).get("id").asText());
        assertThat(pageVersionRepository.findByPage_IdOrderByVersionNoDesc(pageId)).hasSize(1);

        mockMvc.perform(
                post("/api/pages/{pageId}/blocks", pageId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(
                        new BlockUpsertRequest(null, "paragraph", contentNode("First versioned block"), new BigDecimal("10"), null)
                    ))
            )
            .andExpect(status().isCreated());

        List<PageVersion> versions = pageVersionRepository.findByPage_IdOrderByVersionNoDesc(pageId);
        assertThat(versions).hasSize(2);
        assertThat(versions).extracting(PageVersion::getVersionNo).containsExactly(2L, 1L);
    }

    @Test
    void restoreEndpointRestoresSnapshotAndCreatesRestoredVersion() throws Exception {
        User user = createUser();

        UUID pageId = UUID.fromString(readJson(
            mockMvc.perform(
                    post("/api/pages")
                        .header(AUTHORIZATION, bearerToken(user))
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PageUpsertRequest("Original title", null, null)))
                )
                .andExpect(status().isCreated())
                .andReturn()
        ).get("id").asText());

        UUID blockId = UUID.fromString(readJson(
            mockMvc.perform(
                    post("/api/pages/{pageId}/blocks", pageId)
                        .header(AUTHORIZATION, bearerToken(user))
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                            new BlockUpsertRequest(null, "paragraph", contentNode("Old block"), new BigDecimal("10"), null)
                        ))
                )
                .andExpect(status().isCreated())
                .andReturn()
        ).get("id").asText());

        mockMvc.perform(
                put("/api/pages/{id}", pageId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Changed title", null, null)))
            )
            .andExpect(status().isOk());

        mockMvc.perform(
                put("/api/blocks/{id}", blockId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(
                        new BlockUpsertRequest(null, "paragraph", contentNode("New block"), new BigDecimal("10"), null)
                    ))
            )
            .andExpect(status().isOk());

        MvcResult versionsResult = mockMvc.perform(get("/api/pages/{pageId}/versions", pageId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(4))
            .andReturn();

        JsonNode versionsJson = readJson(versionsResult);
        UUID restoreVersionId = null;
        for (JsonNode versionNode : versionsJson) {
            if (versionNode.get("versionNo").asLong() == 2L) {
                restoreVersionId = UUID.fromString(versionNode.get("id").asText());
                break;
            }
        }
        assertThat(restoreVersionId).isNotNull();

        mockMvc.perform(
                post("/api/pages/{pageId}/versions/{versionId}/restore", pageId, restoreVersionId)
                    .header(AUTHORIZATION, bearerToken(user))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.restoredFromVersionId").value(restoreVersionId.toString()))
            .andExpect(jsonPath("$.page.title").value("Original title"))
            .andExpect(jsonPath("$.page.blocks[0].content.text").value("Old block"));

        List<PageVersion> versionsAfterRestore = pageVersionRepository.findByPage_IdOrderByVersionNoDesc(pageId);
        PageVersion latestVersion = versionsAfterRestore.stream()
            .max(Comparator.comparingLong(PageVersion::getVersionNo))
            .orElseThrow();

        assertThat(latestVersion.getRestoredFromVersion()).isNotNull();
        assertThat(latestVersion.getRestoredFromVersion().getId()).isEqualTo(restoreVersionId);
    }

    @Test
    void mutatingRequestCreatesAuditLogWithJwtDerivedUserId() throws Exception {
        User user = createUser();

        MvcResult createPageResult = mockMvc.perform(
                post("/api/pages")
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Audited page", null, null)))
            )
            .andExpect(status().isCreated())
            .andReturn();

        UUID pageId = UUID.fromString(readJson(createPageResult).get("id").asText());

        List<AuditLog> auditLogs = auditLogRepository.findByUser_IdOrderByOccurredAtDesc(user.getId());
        assertThat(auditLogs).isNotEmpty();

        AuditLog latestAuditLog = auditLogs.get(0);
        assertThat(latestAuditLog.getAction()).isEqualTo("page.create");
        assertThat(latestAuditLog.getReferenceType()).isEqualTo("page");
        assertThat(latestAuditLog.getReferenceId()).isEqualTo(pageId);
        assertThat(latestAuditLog.getUser().getId()).isEqualTo(user.getId());
        assertThat(latestAuditLog.getPayload().get("title").asText()).isEqualTo("Audited page");
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
