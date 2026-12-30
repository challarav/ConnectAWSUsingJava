package com.aws;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
@SpringBootApplication
public class AwsApplication {

    public static void main(String[] args) {
        SpringApplication app =
                new SpringApplication(AwsApplication.class);

        app.addListeners(
                (ApplicationListener<ApplicationEnvironmentPreparedEvent>) event -> {

                    String region = event.getEnvironment()
                            .getProperty("aws.region");
                    System.out.println("AWS Region: " + region);

                }
        );

        app.run(args);
    }
}
