package com.secondhand.purchase.service;

import com.secondhand.purchase.entity.Category;
import com.secondhand.purchase.entity.Product;
import com.secondhand.purchase.entity.ProductDetail;
import com.secondhand.purchase.repository.CategoryRepository;
import com.secondhand.purchase.repository.ProductDetailRepository;
import com.secondhand.purchase.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductDetailRepository productDetailRepository;

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public List<Product> getProductsByCategoryId(Integer categoryId) {
        return productRepository.findByCategoryCategoryId(categoryId);
    }

    public Product createProduct(String productName, Integer categoryId) {
        return createProduct(productName, categoryId, null);
    }

    public Product createProduct(String productName, Integer categoryId, Double price) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new RuntimeException("ไม่พบหมวดหมู่สินค้า ID: " + categoryId));
        Product product = Product.builder()
                .productName(productName)
                .price(price)
                .category(category)
                .build();
        return productRepository.save(product);
    }

    public Product updateProduct(Integer id, String productName, Integer categoryId) {
        return updateProduct(id, productName, categoryId, null);
    }

    public Product updateProduct(Integer id, String productName, Integer categoryId, Double price) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ไม่พบสินค้า ID: " + id));
        if (categoryId != null) {
            Category category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new RuntimeException("ไม่พบหมวดหมู่สินค้า ID: " + categoryId));
            product.setCategory(category);
        }
        product.setProductName(productName);
        if (price != null) {
            product.setPrice(price);
        }
        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Integer id) {
        if (productDetailRepository.existsActiveByProductId(id)) {
            throw new RuntimeException("มีการลงขายสินค้านี้อยู่ไม่สามารถลบได้");
        }
        // ปลดการเชื่อมโยงกับรายการสินค้าที่เคยเสร็จสิ้นแล้ว (COMPLETED / CANCELLED) เพื่อให้ลบได้โดยไม่ติด Foreign Key
        List<ProductDetail> details = productDetailRepository.findByProductProductId(id);
        for (ProductDetail pd : details) {
            pd.setProduct(null);
            productDetailRepository.save(pd);
        }
        productRepository.deleteById(id);
    }
}
