package com.secondhand.purchase.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "กรุณากรอกอีเมล")
    private String email;

    @NotBlank(message = "กรุณากรอกรหัสผ่าน")
    private String password;
}
