package com.secondhand.purchase.service;

import com.secondhand.purchase.entity.Category;
import com.secondhand.purchase.entity.Product;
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
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ProductDetailRepository productDetailRepository;

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category getCategoryById(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ไม่พบหมวดหมู่สินค้า ID: " + id));
    }

    public Category saveCategory(Category category) {
        if (category.getCategoryName() != null) {
            String trimmed = category.getCategoryName().trim();
            categoryRepository.findByCategoryNameIgnoreCase(trimmed).ifPresent(c -> {
                throw new RuntimeException("ชื่อหมวดหมู่ \"" + trimmed + "\" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น (ชื่อหมวดหมู่ห้ามซ้ำกัน)");
            });
            category.setCategoryName(trimmed);
        }
        return categoryRepository.save(category);
    }

    public Category updateCategory(Integer id, Category updated) {
        Category category = getCategoryById(id);
        if (updated.getCategoryName() != null) {
            String trimmed = updated.getCategoryName().trim();
            categoryRepository.findByCategoryNameIgnoreCase(trimmed).ifPresent(c -> {
                if (!c.getCategoryId().equals(id)) {
                    throw new RuntimeException("ชื่อหมวดหมู่ \"" + trimmed + "\" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น (ชื่อหมวดหมู่ห้ามซ้ำกัน)");
                }
            });
            category.setCategoryName(trimmed);
        }
        category.setDescription(updated.getDescription());
        return categoryRepository.save(category);
    }

    @Transactional
    public void deleteCategory(Integer id) {
        if (productDetailRepository.existsActiveByCategoryId(id)) {
            throw new RuntimeException("มีการลงขายสินค้านี้อยู่ไม่สามารถลบได้");
        }
        // ปลดการเชื่อมโยงหมวดหมู่ของสินค้าในหมวดหมู่นี้
        List<Product> products = productRepository.findByCategoryCategoryId(id);
        for (Product p : products) {
            p.setCategory(null);
            productRepository.save(p);
        }
        categoryRepository.deleteById(id);
    }
}
