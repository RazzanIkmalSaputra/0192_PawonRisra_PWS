const { Op } = require('sequelize');
const { Category, Product } = require('../models');

// 1. GET /api/categories (REQ-CAT-01 & REQ-CAT-02)
const getAllCategories = async (req, res) => {
  try {
    const { search } = req.query;
    const whereClause = {};

    if (search && search.trim() !== '') {
      whereClause.name = { [Op.iLike]: `%${search.trim()}%` };
    }

    const categories = await Category.findAll({
      where: whereClause,
      order: [['id', 'ASC']],
    });

    return res.status(200).json({
      message: 'Daftar kategori berhasil diambil.',
      data: categories,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil daftar kategori.',
      error: error.message,
    });
  }
};

// 2. POST /api/categories (REQ-CAT-03 - Khusus Admin)
const createCategory = async (req, res) => {
  try {
    const { name, description, extra_attributes } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        message: 'Nama kategori wajib diisi.',
      });
    }

    const newCategory = await Category.create({
      name: name.trim(),
      description: description || null,
      extra_attributes: extra_attributes || [],
    });

    return res.status(201).json({
      message: 'Kategori baru berhasil ditambahkan.',
      data: newCategory,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menambahkan kategori baru.',
      error: error.message,
    });
  }
};

// 3. PUT /api/categories/:id (REQ-CAT-04 - Khusus Admin)
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, extra_attributes } = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({
        message: 'Kategori tidak ditemukan.',
      });
    }

    if (name !== undefined && name.trim() === '') {
      return res.status(400).json({
        message: 'Nama kategori tidak boleh kosong.',
      });
    }

    await category.update({
      name: name !== undefined ? name.trim() : category.name,
      description: description !== undefined ? description : category.description,
      extra_attributes:
        extra_attributes !== undefined ? extra_attributes : category.extra_attributes,
    });

    return res.status(200).json({
      message: 'Data kategori berhasil diperbarui.',
      data: category,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal memperbarui data kategori.',
      error: error.message,
    });
  }
};

// 4. DELETE /api/categories/:id (REQ-CAT-05 - Khusus Admin)
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({
        message: 'Kategori tidak ditemukan.',
      });
    }

    // Cegah penghapusan jika masih ada produk yang terhubung ke kategori ini
    const relatedProductsCount = await Product.count({
      where: { category_id: id },
    });

    if (relatedProductsCount > 0) {
      return res.status(400).json({
        message: `Kategori tidak dapat dihapus karena masih digunakan oleh ${relatedProductsCount} produk.`,
      });
    }

    await category.destroy();

    return res.status(200).json({
      message: 'Kategori berhasil dihapus.',
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus kategori.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};