package com.civicfix.backend.service;

import com.civicfix.backend.dto.CategoryRequest;
import com.civicfix.backend.dto.CategoryResponse;
import com.civicfix.backend.entity.Category;
import com.civicfix.backend.entity.Department;
import com.civicfix.backend.repository.CategoryRepository;
import com.civicfix.backend.repository.DepartmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final DepartmentRepository departmentRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            DepartmentRepository departmentRepository) {

        this.categoryRepository = categoryRepository;
        this.departmentRepository = departmentRepository;
    }

    public CategoryResponse createCategory(CategoryRequest request) {

        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException(
                    "Category name is required");
        }

        String name = request.name().trim();

        if (categoryRepository.existsByName(name)) {
            throw new IllegalArgumentException(
                    "Category already exists");
        }

        Department department = departmentRepository
                .findById(request.departmentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Department not found"));

        if (!department.isActive()) {
            throw new IllegalArgumentException(
                    "Department is inactive");
        }

        Category category = new Category();

        category.setName(name);
        category.setDescription(request.description());
        category.setDepartment(department);
        category.setActive(true);

        return toResponse(categoryRepository.save(category));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {

        return categoryRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategories() {

        return categoryRepository.findByActiveTrue()
                .stream()
                .filter(category -> category.getDepartment().isActive())
                .map(this::toResponse)
                .toList();
    }

    public CategoryResponse deactivateCategory(Long id) {

        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Category not found"));

        category.setActive(false);

        return toResponse(categoryRepository.save(category));
    }

    private CategoryResponse toResponse(Category category) {

        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getDepartment().getId(),
                category.getDepartment().getName(),
                category.isActive(),
                category.getCreatedAt()
        );
    }
}