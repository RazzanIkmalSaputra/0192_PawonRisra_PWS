const { Op } = require('sequelize');
const { sequelize, StockMovement, Product } = require('../models');

// 1. GET /api/stock-movements — Khusus Admin (?search=<produk/catatan>)
const getAllStockMovements = async (req, res) => {
  try {
    const { search } = req.query;
    const productWhere = {};
    const movementWhere = {};

    if (search) {
      productWhere.name = { [Op.iLike]: `%${search}%` };
      movementWhere[Op.or] = [
        { notes: { [Op.iLike]: `%${search}%` } },
        { '$product.name$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    const products = await Product.findAll({
      where: productWhere,
      attributes: ['id', 'name', 'stock', 'min_stock', 'image_url'],
      order: [['id', 'ASC']],
    });

    const movements = await StockMovement.findAll({
      where: movementWhere,
      include: [
        { model: Product, as: 'product', attributes: ['id', 'name', 'stock', 'min_stock'] },
      ],
      order: [['id', 'DESC']],
    });

    return res.status(200).json({
      message: 'Daftar stok produk dan riwayat mutasi berhasil diambil.',
      data: {
        products,
        movements,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil data stok dan mutasi.',
      error: error.message,
    });
  }
};

// 2. POST /api/stock-movements — Khusus Admin
const createStockMovement = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { product_id, type, quantity, notes, extra_attributes } = req.body;

    if (
      product_id === undefined ||
      product_id === null ||
      String(product_id).trim() === '' ||
      !type ||
      quantity === undefined ||
      quantity === null ||
      String(quantity).trim() === ''
    ) {
      await t.rollback();
      return res.status(400).json({
        message: 'Produk, jenis mutasi, dan jumlah wajib diisi.',
      });
    }

    const parsedProductId = Number(product_id);
    if (!Number.isInteger(parsedProductId) || parsedProductId <= 0) {
      await t.rollback();
      return res.status(400).json({
        message: 'ID produk tidak valid.',
      });
    }

    if (!['MASUK', 'KELUAR'].includes(type)) {
      await t.rollback();
      return res.status(400).json({
        message: 'Jenis mutasi tidak valid. Gunakan MASUK atau KELUAR.',
      });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      await t.rollback();
      return res.status(400).json({
        message: 'Jumlah mutasi harus berupa bilangan bulat lebih dari 0.',
      });
    }

    const product = await Product.findByPk(parsedProductId, { transaction: t });
    if (!product) {
      await t.rollback();
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    let newStock = product.stock;
    if (type === 'MASUK') {
      newStock += qty;
    } else {
      if (qty > product.stock) {
        await t.rollback();
        return res.status(400).json({
          message: `Stok KELUAR melebihi stok tersedia (${product.stock}).`,
        });
      }
      newStock -= qty;
    }

    const movement = await StockMovement.create(
      {
        product_id: product.id,
        type,
        quantity: qty,
        notes: notes || null,
        extra_attributes: extra_attributes || null,
      },
      { transaction: t }
    );

    await product.update({ stock: newStock }, { transaction: t });
    await t.commit();

    return res.status(201).json({
      message: 'Mutasi stok berhasil dicatat dan stok produk diperbarui.',
      data: {
        movement,
        current_stock: newStock,
      },
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal mencatat mutasi stok.',
      error: error.message,
    });
  }
};

// 3. PUT /api/stock-movements/:id — Khusus Admin ({ notes, min_stock })
const updateStockMovement = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { notes, min_stock } = req.body;

    const movement = await StockMovement.findByPk(id, { transaction: t });
    if (!movement) {
      await t.rollback();
      return res.status(404).json({ message: 'Riwayat mutasi tidak ditemukan.' });
    }

    if (notes !== undefined) {
      await movement.update({ notes }, { transaction: t });
    }

    if (min_stock !== undefined) {
      if (min_stock === null || String(min_stock).trim() === '') {
        await t.rollback();
        return res.status(400).json({ message: 'Batas minimum stok harus berupa bilangan bulat minimal 0.' });
      }
      const parsedMinStock = Number(min_stock);
      if (!Number.isInteger(parsedMinStock) || parsedMinStock < 0) {
        await t.rollback();
        return res.status(400).json({ message: 'Batas minimum stok harus berupa bilangan bulat minimal 0.' });
      }
      const product = await Product.findByPk(movement.product_id, { transaction: t });
      if (product) {
        await product.update({ min_stock: parsedMinStock }, { transaction: t });
      }
    }

    await t.commit();

    const updated = await StockMovement.findByPk(id, {
      include: [
        { model: Product, as: 'product', attributes: ['id', 'name', 'stock', 'min_stock'] },
      ],
    });

    return res.status(200).json({
      message: 'Catatan mutasi / batas minimum stok berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal memperbarui catatan mutasi stok.',
      error: error.message,
    });
  }
};

// 4. DELETE /api/stock-movements/:id — Khusus Admin (hapus & sesuaikan selisih stok)
const deleteStockMovement = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    const movement = await StockMovement.findByPk(id, { transaction: t });
    if (!movement) {
      await t.rollback();
      return res.status(404).json({ message: 'Riwayat mutasi tidak ditemukan.' });
    }

    const product = await Product.findByPk(movement.product_id, { transaction: t });
    if (product) {
      const adjustedStock =
        movement.type === 'MASUK'
          ? product.stock - movement.quantity
          : product.stock + movement.quantity;

      if (adjustedStock < 0) {
        await t.rollback();
        return res.status(400).json({
          message: 'Riwayat tidak dapat dihapus karena akan membuat stok menjadi negatif.',
        });
      }

      await product.update({ stock: adjustedStock }, { transaction: t });
    }

    await movement.destroy({ transaction: t });
    await t.commit();

    return res.status(200).json({
      message: 'Riwayat mutasi berhasil dihapus dan stok produk disesuaikan.',
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal menghapus riwayat mutasi stok.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllStockMovements,
  createStockMovement,
  updateStockMovement,
  deleteStockMovement,
};