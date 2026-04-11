package com.project.MTShack.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.AuditLogRepository;
import com.project.MTShack.domain.repository.BlockRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.PageTemplateRepository;
import com.project.MTShack.domain.repository.PageVersionRepository;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.security.JwtTokenService;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
public abstract class AbstractPostgresIntegrationTest {

    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine")
        .withDatabaseName("mtshack_test")
        .withUsername("postgres")
        .withPassword("postgres");

    static {
        if (!POSTGRES.isRunning()) {
            POSTGRES.start();
        }
    }

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected PageRepository pageRepository;

    @Autowired
    protected PageTemplateRepository pageTemplateRepository;

    @Autowired
    protected BlockRepository blockRepository;

    @Autowired
    protected PageVersionRepository pageVersionRepository;

    @Autowired
    protected AuditLogRepository auditLogRepository;

    @Autowired
    protected JwtTokenService jwtTokenService;

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", POSTGRES::getDriverClassName);
        registry.add("spring.flyway.url", POSTGRES::getJdbcUrl);
        registry.add("spring.flyway.user", POSTGRES::getUsername);
        registry.add("spring.flyway.password", POSTGRES::getPassword);
        registry.add("spring.data.redis.host", () -> "localhost");
        registry.add("spring.data.redis.port", () -> "6379");
    }

    @BeforeEach
    void cleanDatabase() {
        jdbcTemplate.execute(
            """
            truncate table
                audit_logs,
                page_versions,
                table_embeds,
                page_links,
                comments,
                blocks,
                pages,
                page_templates,
                file_assets,
                users
            cascade
            """
        );
    }

    protected User createUser() {
        User user = new User();
        user.setEmail("user-" + UUID.randomUUID() + "@test.local");
        user.setPasswordHash("password");
        user.setDisplayName("Test User");
        user.setActive(true);
        return userRepository.save(user);
    }

    protected String bearerToken(User user) {
        return "Bearer " + jwtTokenService.issueToken(user).token();
    }

    protected Page createPageEntity(User user, String title) {
        Page page = new Page();
        page.setTitle(title);
        page.setCreatedBy(user);
        page.setCurrentRevision(0L);
        return pageRepository.save(page);
    }

    protected Block createBlockEntity(Page page, User user, String blockType, BigDecimal position, JsonNode content) {
        Block block = new Block();
        block.setPage(page);
        block.setCreatedBy(user);
        block.setBlockType(blockType);
        block.setPosition(position);
        block.setContent(content != null ? content : JsonNodeFactory.instance.objectNode());
        return blockRepository.save(block);
    }

    protected JsonNode contentNode(String text) {
        return objectMapper.createObjectNode().put("text", text);
    }
}
