package com.secondhand.purchase.repository;

import com.secondhand.purchase.entity.ProductDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ProductDetailRepository extends JpaRepository<ProductDetail, Integer> {
    List<ProductDetail> findBySaleRequestRequestId(Integer requestId);
    List<ProductDetail> findByProductProductId(Integer productId);
    List<ProductDetail> findByProductCategoryCategoryId(Integer categoryId);
    boolean existsByProductProductId(Integer productId);
    boolean existsByProductCategoryCategoryId(Integer categoryId);

    @Query("SELECT COUNT(pd) > 0 FROM ProductDetail pd WHERE pd.product.productId = :productId AND (pd.saleRequest.status IS NULL OR pd.saleRequest.status NOT IN ('COMPLETED', 'CANCELLED'))")
    boolean existsActiveByProductId(@Param("productId") Integer productId);

    @Query("SELECT COUNT(pd) > 0 FROM ProductDetail pd WHERE pd.product.category.categoryId = :categoryId AND (pd.saleRequest.status IS NULL OR pd.saleRequest.status NOT IN ('COMPLETED', 'CANCELLED'))")
    boolean existsActiveByCategoryId(@Param("categoryId") Integer categoryId);
}
