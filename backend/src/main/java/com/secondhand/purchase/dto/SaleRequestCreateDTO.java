package com.secondhand.purchase.dto;

import lombok.*;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaleRequestCreateDTO {
    private Integer memberId;
    private List<ProductDetailInputDTO> items;
}
