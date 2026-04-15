package com.project.MTShack.service;

import com.project.MTShack.api.dto.AiCompletionRequest;
import com.project.MTShack.api.dto.AiCompletionResponse;

public interface AiGatewayService {

    AiCompletionResponse complete(AiCompletionRequest request);
}
