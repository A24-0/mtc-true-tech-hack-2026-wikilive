package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.AiCompletionRequest;
import com.project.MTShack.api.dto.AiCompletionResponse;
import com.project.MTShack.service.AiGatewayService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiGatewayService aiGatewayService;

    public AiController(AiGatewayService aiGatewayService) {
        this.aiGatewayService = aiGatewayService;
    }

    @PostMapping("/complete")
    public ResponseEntity<AiCompletionResponse> complete(@Valid @RequestBody AiCompletionRequest request) {
        return ResponseEntity.ok(aiGatewayService.complete(request));
    }
}
