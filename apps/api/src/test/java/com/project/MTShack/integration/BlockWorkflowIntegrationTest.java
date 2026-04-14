package com.project.MTShack.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.AutosaveBlockRequest;
import com.project.MTShack.api.dto.BlockReorderItemRequest;
import com.project.MTShack.api.dto.BlockReorderRequest;
import com.project.MTShack.api.dto.BlockUpsertRequest;
import com.project.MTShack.api.dto.PageAutosaveRequest;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class BlockWorkflowIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void createUpdateAndDeleteBlockInsidePage() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Blocks page");

        MvcResult createResult = mockMvc.perform(
                post("/api/pages/{pageId}/blocks", page.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(
                        new BlockUpsertRequest(null, "paragraph", contentNode("Initial"), new BigDecimal("10"), null)
                    ))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.blockType").value("paragraph"))
            .andReturn();

        UUID blockId = UUID.fromString(readJson(createResult).get("id").asText());

        mockMvc.perform(
                put("/api/blocks/{id}", blockId)
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(
                        new BlockUpsertRequest(null, "heading", contentNode("Updated"), new BigDecimal("20"), null)
                    ))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.blockType").value("heading"))
            .andExpect(jsonPath("$.content.text").value("Updated"));

        mockMvc.perform(delete("/api/blocks/{id}", blockId).header(AUTHORIZATION, bearerToken(user)))
            .andExpect(status().isNoContent());

        assertThat(blockRepository.findById(blockId)).isEmpty();
    }

    @Test
    void reorderBlocksWithinTheSamePage() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Reorder page");
        Block first = createBlockEntity(page, user, "paragraph", new BigDecimal("10"), contentNode("First"));
        Block second = createBlockEntity(page, user, "paragraph", new BigDecimal("20"), contentNode("Second"));

        BlockReorderRequest request = new BlockReorderRequest(List.of(
            new BlockReorderItemRequest(first.getId(), null, new BigDecimal("20")),
            new BlockReorderItemRequest(second.getId(), null, new BigDecimal("10"))
        ));

        mockMvc.perform(
                patch("/api/pages/{pageId}/blocks/reorder", page.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(second.getId().toString()))
            .andExpect(jsonPath("$[1].id").value(first.getId().toString()));

        List<Block> reordered = blockRepository.findByPage_IdOrderByPositionAsc(page.getId());
        assertThat(reordered).extracting(Block::getId).containsExactly(second.getId(), first.getId());
    }

    @Test
    void rejectReorderIfBlockDoesNotBelongToThePage() throws Exception {
        User user = createUser();
        Page firstPage = createPageEntity(user, "Page one");
        Page secondPage = createPageEntity(user, "Page two");
        Block validBlock = createBlockEntity(firstPage, user, "paragraph", new BigDecimal("10"), contentNode("A"));
        Block foreignBlock = createBlockEntity(secondPage, user, "paragraph", new BigDecimal("10"), contentNode("B"));

        BlockReorderRequest request = new BlockReorderRequest(List.of(
            new BlockReorderItemRequest(validBlock.getId(), null, new BigDecimal("20")),
            new BlockReorderItemRequest(foreignBlock.getId(), null, new BigDecimal("10"))
        ));

        mockMvc.perform(
                patch("/api/pages/{pageId}/blocks/reorder", firstPage.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request))
            )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Block does not belong to the requested page: " + foreignBlock.getId()));
    }

    @Test
    void autosaveUpdatesPageMetadata() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Autosave draft");
        Instant autosavedAt = Instant.parse("2026-04-11T12:00:00Z");

        PageAutosaveRequest request = new PageAutosaveRequest("Autosaved title", "", 7L, null, autosavedAt);

        mockMvc.perform(
                patch("/api/pages/{id}/autosave", page.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Autosaved title"))
            .andExpect(jsonPath("$.currentRevision").value(7))
            .andExpect(jsonPath("$.lastAutosavedAt").value(autosavedAt.toString()));

        Page updatedPage = pageRepository.findById(page.getId()).orElseThrow();
        assertThat(updatedPage.getTitle()).isEqualTo("Autosaved title");
        assertThat(updatedPage.getCurrentRevision()).isEqualTo(7L);
        assertThat(updatedPage.getLastAutosavedAt()).isEqualTo(autosavedAt);
    }

    @Test
    void autosaveWithBlocksUpdatesAndUpsertsBlocksSafely() throws Exception {
        User user = createUser();
        Page page = createPageEntity(user, "Autosave blocks");
        Block existingBlock = createBlockEntity(page, user, "paragraph", new BigDecimal("10"), contentNode("Old"));
        Instant autosavedAt = Instant.parse("2026-04-11T13:00:00Z");

        PageAutosaveRequest request = new PageAutosaveRequest(
            "Autosave blocks updated",
            null,
            3L,
            List.of(
                new AutosaveBlockRequest(existingBlock.getId(), null, "paragraph", contentNode("Updated"), new BigDecimal("15"), null),
                new AutosaveBlockRequest(null, null, "todo", contentNode("New block"), new BigDecimal("25"), null)
            ),
            autosavedAt
        );

        mockMvc.perform(
                patch("/api/pages/{id}/autosave", page.getId())
                    .header(AUTHORIZATION, bearerToken(user))
                    .contentType(APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Autosave blocks updated"))
            .andExpect(jsonPath("$.blocks.length()").value(2));

        List<Block> blocks = blockRepository.findByPage_IdOrderByPositionAsc(page.getId());
        assertThat(blocks).hasSize(2);
        assertThat(blocks).extracting(Block::getBlockType).containsExactly("paragraph", "todo");
        assertThat(blocks.get(0).getContent().get("text").asText()).isEqualTo("Updated");
        assertThat(blocks.get(1).getContent().get("text").asText()).isEqualTo("New block");
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
