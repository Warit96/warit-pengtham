package com.secondhand.purchase.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductDetailInputDTO {
    private Integer categoryId;
    private Integer productId;
    private String customProductName;
    private Integer quantity;
    private String picture; // URL or base64 image path
    private String itemDescription; // รายละเอียดสินค้า สภาพ หรือตำหนิ
}
