package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.AppStatusResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RootController {

    private final String applicationName;

    public RootController(@Value("${spring.application.name:MTShack}") String applicationName) {
        this.applicationName = applicationName;
    }

    @GetMapping("/")
    public ResponseEntity<AppStatusResponse> root() {
        return ResponseEntity.ok(new AppStatusResponse(
            applicationName,
            "UP",
            "MTShack backend is running"
        ));
    }
}
