package com.secondhand.purchase.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "กรุณากรอกชื่อ")
    @Pattern(regexp = "^[\\u0E00-\\u0E7F\\s]{2,50}$", message = "ชื่อต้องเป็นภาษาไทย ความยาว 2 - 50 ตัวอักษร")
    private String firstName;

    @NotBlank(message = "กรุณากรอกนามสกุล")
    @Pattern(regexp = "^[\\u0E00-\\u0E7F\\s]{2,50}$", message = "นามสกุลต้องเป็นภาษาไทย ความยาว 2 - 50 ตัวอักษร")
    private String lastName;

    @NotBlank(message = "กรุณากรอกอีเมล")
    @Email(message = "รูปแบบอีเมลไม่ถูกต้อง")
    private String email;

    @NotBlank(message = "กรุณากรอกเบอร์โทรศัพท์")
    @Pattern(regexp = "^(06|07|08|09)\\d{8}$", message = "เบอร์โทรศัพท์ต้องขึ้นต้นด้วย 06, 07, 08 หรือ 09 และมี 10 หลัก")
    private String phoneNumber;

    @NotBlank(message = "กรุณากรอกรหัสผ่าน")
    @Pattern(regexp = "^[0-9]{4,20}$", message = "รหัสผ่านต้องเป็นตัวเลขเท่านั้น")
    private String password;
}
