package com.project.MTShack.service.impl;

import com.project.MTShack.api.dto.FileAssetResponse;
import com.project.MTShack.config.MinioProperties;
import com.project.MTShack.domain.entity.FileAsset;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.FileAssetRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.exception.UnauthorizedException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.FileStorageService;
import io.minio.BucketExistsArgs;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.http.Method;
import jakarta.annotation.PostConstruct;
import jakarta.transaction.Transactional;
import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class MinioFileStorageServiceImpl implements FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(MinioFileStorageServiceImpl.class);
    private static final int PRESIGNED_URL_EXPIRY_MINUTES = 60;

    private final MinioClient minioClient;
    private final MinioProperties minioProperties;
    private final FileAssetRepository fileAssetRepository;
    private final ActorResolverService actorResolverService;

    public MinioFileStorageServiceImpl(
        MinioClient minioClient,
        MinioProperties minioProperties,
        FileAssetRepository fileAssetRepository,
        ActorResolverService actorResolverService
    ) {
        this.minioClient = minioClient;
        this.minioProperties = minioProperties;
        this.fileAssetRepository = fileAssetRepository;
        this.actorResolverService = actorResolverService;
    }

    @PostConstruct
    void initBucket() {
        try {
            boolean exists = minioClient.bucketExists(
                BucketExistsArgs.builder().bucket(minioProperties.getBucket()).build()
            );
            if (!exists) {
                minioClient.makeBucket(
                    MakeBucketArgs.builder().bucket(minioProperties.getBucket()).build()
                );
                log.info("Created MinIO bucket: {}", minioProperties.getBucket());
            }
        } catch (Exception e) {
            log.warn("Could not initialize MinIO bucket '{}': {}", minioProperties.getBucket(), e.getMessage());
        }
    }

    @Override
    public FileAssetResponse upload(MultipartFile file, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);

        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File must not be empty");
        }

        String originalFilename = StringUtils.hasText(file.getOriginalFilename())
            ? file.getOriginalFilename()
            : "unknown";
        String extension = StringUtils.getFilenameExtension(originalFilename);
        String objectKey = UUID.randomUUID() + (extension != null ? "." + extension : "");
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(
                PutObjectArgs.builder()
                    .bucket(minioProperties.getBucket())
                    .object(objectKey)
                    .stream(inputStream, file.getSize(), -1)
                    .contentType(contentType)
                    .build()
            );
        } catch (Exception e) {
            throw new BadRequestException("Failed to upload file: " + e.getMessage());
        }

        FileAsset asset = new FileAsset();
        asset.setBucketName(minioProperties.getBucket());
        asset.setObjectKey(objectKey);
        asset.setOriginalFilename(originalFilename);
        asset.setMimeType(contentType);
        asset.setSizeBytes(file.getSize());
        asset.setUploadedBy(actor);

        FileAsset saved = fileAssetRepository.save(asset);
        return toResponse(saved);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public FileAssetResponse getAsset(UUID fileId) {
        return toResponse(findAsset(fileId));
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public String generateDownloadUrl(UUID fileId) {
        FileAsset asset = findAsset(fileId);
        try {
            return minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                    .method(Method.GET)
                    .bucket(asset.getBucketName())
                    .object(asset.getObjectKey())
                    .expiry(PRESIGNED_URL_EXPIRY_MINUTES, TimeUnit.MINUTES)
                    .build()
            );
        } catch (Exception e) {
            throw new BadRequestException("Failed to generate download URL: " + e.getMessage());
        }
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public InputStream downloadStream(UUID fileId) {
        FileAsset asset = findAsset(fileId);
        try {
            return minioClient.getObject(
                io.minio.GetObjectArgs.builder()
                    .bucket(asset.getBucketName())
                    .object(asset.getObjectKey())
                    .build()
            );
        } catch (Exception e) {
            throw new BadRequestException("Failed to download file: " + e.getMessage());
        }
    }

    @Override
    public void delete(UUID fileId, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        FileAsset asset = findAsset(fileId);

        if (!asset.getUploadedBy().getId().equals(actor.getId())) {
            throw new UnauthorizedException("Only the uploader can delete this file");
        }

        try {
            minioClient.removeObject(
                RemoveObjectArgs.builder()
                    .bucket(asset.getBucketName())
                    .object(asset.getObjectKey())
                    .build()
            );
        } catch (Exception e) {
            log.warn("Failed to remove object from MinIO: {}", e.getMessage());
        }

        fileAssetRepository.delete(asset);
    }

    private FileAsset findAsset(UUID fileId) {
        return fileAssetRepository.findById(fileId)
            .orElseThrow(() -> new ResourceNotFoundException("File not found: " + fileId));
    }

    private FileAssetResponse toResponse(FileAsset asset) {
        String url = "/api/files/" + asset.getId() + "/download";
        return new FileAssetResponse(
            asset.getId(),
            asset.getOriginalFilename(),
            asset.getMimeType(),
            asset.getSizeBytes(),
            url,
            asset.getUploadedBy().getId(),
            asset.getCreatedAt()
        );
    }
}
