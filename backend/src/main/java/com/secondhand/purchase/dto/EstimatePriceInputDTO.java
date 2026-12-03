package com.secondhand.purchase.dto;

import lombok.*;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EstimatePriceInputDTO {
    private Integer requestId;
    private Integer adminId;
    // Map of productDetailId to estimatedPrice
    private Map<Integer, Double> itemPrices;
}
