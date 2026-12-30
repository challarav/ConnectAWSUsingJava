package com.aws.controller;

import com.aws.service.S3Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import software.amazon.awssdk.services.sts.StsClient;

@RestController
@RequestMapping("/api/aws/s3")
public class S3Controller {

    private final S3Service s3Service;

    public S3Controller(S3Service s3Service) {
        this.s3Service = s3Service;
    }

    @Value("${aws.region}")
    private String awsRegion;

    // Upload file - http://localhost:8080/api/aws/s3/upload
    @PostMapping( value = "/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<String>  uploadFile(@RequestParam("file") org.springframework.web.multipart.MultipartFile file) throws java.io.IOException {
        String fileName = s3Service.uploadFile(file);
        return ResponseEntity.ok("File uploaded successfully: " + fileName);
    }

    // List files - http://localhost:8080/api/aws/s3/files
    @GetMapping("/files")
    public ResponseEntity<java.util.List<String>> listFiles() {
        return ResponseEntity.ok(s3Service.listFiles());
    }

    // Download file - http://localhost:8080/api/aws/s3/download?fileName=your_file_name
    @GetMapping("/download")
    public ResponseEntity<byte[]> downloadFile(@RequestParam("fileName") String fileName) {
        byte[] fileData = s3Service.downloadFile(fileName);
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=\"" + fileName + "\"")
                .body(fileData);
    }

    @GetMapping("/identity")
    public String checkConnection() {

        try (StsClient stsClient = StsClient.builder()
                .region(software.amazon.awssdk.regions.Region.of(awsRegion))
                .build()) {

            var identity = stsClient.getCallerIdentity();

            return "Connected to AWS. Account: "
                    + identity.account()
                    + ", ARN: "
                    + identity.arn();
        }
    }
}
