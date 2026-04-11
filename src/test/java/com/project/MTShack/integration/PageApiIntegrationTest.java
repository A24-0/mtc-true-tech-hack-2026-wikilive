package com.project.MTShack.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.PageUpsertRequest;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class PageApiIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void createPageAndGetPage() throws Exception {
        User user = createUser();

        MvcResult createResult = mockMvc.perform(
                post("/api/pages")
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Project wiki", null, null)))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Project wiki"))
            .andReturn();

        UUID pageId = UUID.fromString(readJson(createResult).get("id").asText());

        mockMvc.perform(get("/api/pages/{id}", pageId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(pageId.toString()))
            .andExpect(jsonPath("$.title").value("Project wiki"))
            .andExpect(jsonPath("$.blocks").isArray());

        assertThat(pageRepository.findById(pageId)).isPresent();
    }

    @Test
    void updatePage() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Draft");

        mockMvc.perform(
                put("/api/pages/{id}", page.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Published", null, null)))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Published"));

        Page updatedPage = pageRepository.findById(page.getId()).orElseThrow();
        assertThat(updatedPage.getTitle()).isEqualTo("Published");
        assertThat(updatedPage.getUpdatedBy()).isNotNull();
        assertThat(updatedPage.getUpdatedBy().getId()).isEqualTo(user.getId());
    }

    @Test
    void deletePage() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Disposable");

        mockMvc.perform(delete("/api/pages/{id}", page.getId()).header(AUTHORIZATION, bearerToken(user)))
            .andExpect(status().isNoContent());

        assertThat(pageRepository.findById(page.getId())).isEmpty();
    }

    @Test
    void protectedMutatingEndpointRejectsMissingToken() throws Exception {
        mockMvc.perform(
                post("/api/pages")
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("No auth", null, null)))
            )
            .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedMutatingEndpointAcceptsValidToken() throws Exception {
        User user = createUser();

        mockMvc.perform(
                post("/api/pages")
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new PageUpsertRequest("Authorized", null, null)))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.createdById").value(user.getId().toString()));
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
