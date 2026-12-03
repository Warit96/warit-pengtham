package com.secondhand.purchase.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {
    private String token;
    @Builder.Default
    private String tokenType = "Bearer";
    private Integer userId;
    private String email;
    private String name;
    private String role; // "ROLE_MEMBER" or "ROLE_ADMIN"
}
