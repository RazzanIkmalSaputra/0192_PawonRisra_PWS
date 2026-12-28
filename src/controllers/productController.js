const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const { Product, Category, ProductAttribute, OrderItem, StockMovement } = require('../models');

// Helper untuk parsing JSON attributes saat dikirim lewat form-data
const parseAttributes = (rawAttributes) => {
  if (!rawAttributes) return [];
  if (Array.isArray(rawAttributes)) return rawAttributes;
  try {
    const parsed = JSON.parse(rawAttributes);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

// Helper untuk menghapus file foto lama di folder uploads
const removeImageFile = (imageUrl) => {
  if (!imageUrl) return;
  const filename = path.basename(imageUrl);
  const uploadBaseDir = process.env.VERCEL
    ? '/tmp/uploads'
    : path.join(__dirname, '../../uploads');
  const filePath = path.join(uploadBaseDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// 1. GET /api/products — Query ?search=<kata>&category_id=<id>
const getAllProducts = async (req, res) => {
  try {
    const { search, category_id } = req.query;
    const whereClause = {};

    if (category_id) {
      whereClause.category_id = category_id;
    }

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { '$category.name$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    const products = await Product.findAll({
      where: whereClause,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'extra_attributes'] },
        { model: ProductAttribute, as: 'attributes', attributes: ['id', 'attribute_key', 'attribute_value'] },
      ],
      order: [['id', 'DESC']],
    });

    return res.status(200).json({
      message: 'Daftar produk berhasil diambil.',
      data: products,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil daftar produk.',
      error: error.message,
    });
  }
};

// 2. POST /api/products — Khusus Admin
const createProduct = async (req, res) => {
  try {
    const { category_id, name, description, price, stock, min_stock, attributes } = req.body;

    if (
      category_id === undefined ||
      category_id === null ||
      String(category_id).trim() === '' ||
      typeof name !== 'string' ||
      name.trim() === '' ||
      price === undefined ||
      price === null ||
      String(price).trim() === '' ||
      stock === undefined ||
      stock === null ||
      String(stock).trim() === ''
    ) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({
        message: 'Kategori, nama produk, harga, dan stok wajib diisi.',
      });
    }

    const parsedCategoryId = Number(category_id);
    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({
        message: 'ID kategori tidak valid.',
      });
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({
        message: 'Harga harus berupa angka dan lebih dari 0.',
      });
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({
        message: 'Stok harus berupa bilangan bulat minimal 0.',
      });
    }

    let parsedMinStock = 5;
    if (min_stock !== undefined && min_stock !== null && String(min_stock).trim() !== '') {
      parsedMinStock = Number(min_stock);
      if (!Number.isInteger(parsedMinStock) || parsedMinStock < 0) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({
          message: 'Batas minimum stok harus berupa bilangan bulat minimal 0.',
        });
      }
    }

    const category = await Category.findByPk(parsedCategoryId);
    if (!category) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(404).json({
        message: 'Kategori tidak ditemukan.',
      });
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    const newProduct = await Product.create({
      category_id: parsedCategoryId,
      name: name.trim(),
      description: description || null,
      price: parsedPrice,
      stock: parsedStock,
      min_stock: parsedMinStock,
      image_url,
    });

    const parsedAttrs = parseAttributes(attributes);
    if (parsedAttrs.length > 0) {
      const attrRows = parsedAttrs
        .filter((attr) => attr.attribute_key && attr.attribute_value !== undefined)
        .map((attr) => ({
          product_id: newProduct.id,
          attribute_key: attr.attribute_key,
          attribute_value: String(attr.attribute_value),
        }));

      if (attrRows.length > 0) {
        await ProductAttribute.bulkCreate(attrRows);
      }
    }

    const result = await Product.findByPk(newProduct.id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'extra_attributes'] },
        { model: ProductAttribute, as: 'attributes', attributes: ['id', 'attribute_key', 'attribute_value'] },
      ],
    });

    return res.status(201).json({
      message: 'Produk baru berhasil ditambahkan.',
      data: result,
    });
  } catch (error) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(500).json({
      message: 'Gagal menambahkan produk baru.',
      error: error.message,
    });
  }
};

// 3. PUT /api/products/:id — Khusus Admin
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, stock, min_stock, attributes } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(404).json({
        message: 'Produk tidak ditemukan.',
      });
    }

    if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({ message: 'Nama produk tidak boleh kosong.' });
    }

    let parsedPrice = product.price;
    if (price !== undefined) {
      if (price === null || String(price).trim() === '') {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Harga harus berupa angka dan lebih dari 0.' });
      }
      parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Harga harus berupa angka dan lebih dari 0.' });
      }
    }

    let parsedStock = product.stock;
    if (stock !== undefined) {
      if (stock === null || String(stock).trim() === '') {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Stok harus berupa bilangan bulat minimal 0.' });
      }
      parsedStock = Number(stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Stok harus berupa bilangan bulat minimal 0.' });
      }
    }

    let parsedMinStock = product.min_stock;
    if (min_stock !== undefined) {
      if (min_stock === null || String(min_stock).trim() === '') {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Batas minimum stok harus berupa bilangan bulat minimal 0.' });
      }
      parsedMinStock = Number(min_stock);
      if (!Number.isInteger(parsedMinStock) || parsedMinStock < 0) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({ message: 'Batas minimum stok harus berupa bilangan bulat minimal 0.' });
      }
    }

    let parsedCategoryId = product.category_id;
    if (category_id !== undefined) {
      parsedCategoryId = Number(category_id);
      if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(400).json({
          message: 'ID kategori tidak valid.',
        });
      }
      const category = await Category.findByPk(parsedCategoryId);
      if (!category) {
        if (req.file) removeImageFile(req.file.filename);
        return res.status(404).json({
          message: 'Kategori tidak ditemukan.',
        });
      }
    }

    let image_url = product.image_url;
    if (req.file) {
      removeImageFile(product.image_url);
      image_url = `/uploads/${req.file.filename}`;
    }

    await product.update({
      category_id: parsedCategoryId,
      name: name !== undefined ? name.trim() : product.name,
      description: description !== undefined ? description : product.description,
      price: parsedPrice,
      stock: parsedStock,
      min_stock: parsedMinStock,
      image_url,
    });

    if (attributes !== undefined) {
      await ProductAttribute.destroy({ where: { product_id: product.id } });
      const parsedAttrs = parseAttributes(attributes);
      const attrRows = parsedAttrs
        .filter((attr) => attr.attribute_key && attr.attribute_value !== undefined)
        .map((attr) => ({
          product_id: product.id,
          attribute_key: attr.attribute_key,
          attribute_value: String(attr.attribute_value),
        }));

      if (attrRows.length > 0) {
        await ProductAttribute.bulkCreate(attrRows);
      }
    }

    const updated = await Product.findByPk(product.id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'extra_attributes'] },
        { model: ProductAttribute, as: 'attributes', attributes: ['id', 'attribute_key', 'attribute_value'] },
      ],
    });

    return res.status(200).json({
      message: 'Data produk berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(500).json({
      message: 'Gagal memperbarui data produk.',
      error: error.message,
    });
  }
};

// 4. DELETE /api/products/:id — Khusus Admin (ditolak jika sudah masuk order_items / stock_movements)
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        message: 'Produk tidak ditemukan.',
      });
    }

    const usedInOrder = await OrderItem.findOne({ where: { product_id: product.id } });
    if (usedInOrder) {
      return res.status(400).json({
        message: 'Produk tidak dapat dihapus karena sudah tercatat dalam riwayat transaksi pesanan.',
      });
    }

    const hasStockMovement = await StockMovement.findOne({ where: { product_id: product.id } });
    if (hasStockMovement) {
      return res.status(400).json({
        message: 'Produk tidak dapat dihapus karena sudah memiliki riwayat mutasi stok.',
      });
    }

    removeImageFile(product.image_url);
    await ProductAttribute.destroy({ where: { product_id: product.id } });
    await product.destroy();

    return res.status(200).json({
      message: 'Produk berhasil dihapus.',
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus produk.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};