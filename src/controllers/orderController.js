const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const {
  sequelize,
  Order,
  OrderItem,
  Product,
  User,
  StockMovement,
} = require('../models');

// Helper untuk menghapus file bukti bayar jika gagal/dihapus
const removeFile = (fileUrl) => {
  if (!fileUrl) return;
  const filename = path.basename(fileUrl);
  const uploadBaseDir = process.env.VERCEL
    ? '/tmp/uploads'
    : path.join(__dirname, '../../uploads');
  const filePath = path.join(uploadBaseDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// 1. GET /api/orders — Khusus Admin (?search=<pemesan>&status=<status>)
const getAllOrders = async (req, res) => {
  try {
    const { search, status } = req.query;
    const whereClause = {};

    if (status && status !== 'Semua') {
      whereClause.status = status;
    }

    if (search) {
      whereClause['$user.name$'] = { [Op.iLike]: `%${search}%` };
    }

    const orders = await Order.findAll({
      where: whereClause,
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image_url'] }],
        },
      ],
      order: [['id', 'DESC']],
    });

    return res.status(200).json({
      message: 'Daftar pesanan berhasil diambil.',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil daftar pesanan.',
      error: error.message,
    });
  }
};

// 2. GET /api/orders/my — Khusus Customer (?search=<kata>)
const getMyOrders = async (req, res) => {
  try {
    const { search } = req.query;
    const whereClause = { user_id: req.user.id };

    if (search) {
      whereClause[Op.or] = [
        { status: { [Op.iLike]: `%${search}%` } },
        { '$items.product.name$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image_url'] }],
        },
      ],
      order: [['id', 'DESC']],
    });

    return res.status(200).json({
      message: 'Riwayat pesanan berhasil diambil.',
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil riwayat pesanan.',
      error: error.message,
    });
  }
};

// 3. POST /api/orders — Khusus Customer
const createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { shipping_address, extra_attributes, items } = req.body;

    if (typeof shipping_address !== 'string' || !shipping_address.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Alamat pengiriman wajib diisi.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ message: 'Daftar item pesanan tidak boleh kosong.' });
    }

    // Gabungkan item dengan product_id duplikat dan validasi bilangan bulat
    const aggregatedItems = new Map();
    for (const item of items) {
      const productId = Number(item.product_id);
      const qty = Number(item.quantity);

      if (!Number.isInteger(productId) || productId <= 0) {
        await t.rollback();
        return res.status(400).json({ message: 'ID produk tidak valid.' });
      }

      if (
        item.quantity === undefined ||
        item.quantity === null ||
        String(item.quantity).trim() === '' ||
        !Number.isInteger(qty) ||
        qty < 1
      ) {
        await t.rollback();
        return res.status(400).json({
          message: `Jumlah untuk produk dengan ID ${productId} harus berupa bilangan bulat minimal 1.`,
        });
      }

      aggregatedItems.set(productId, (aggregatedItems.get(productId) || 0) + qty);
    }

    let totalAmount = 0;
    const orderItemsData = [];

    for (const [productId, qty] of aggregatedItems.entries()) {
      const product = await Product.findByPk(productId, { transaction: t });
      if (!product) {
        await t.rollback();
        return res.status(404).json({ message: `Produk dengan ID ${productId} tidak ditemukan.` });
      }

      if (qty > product.stock) {
        await t.rollback();
        return res.status(400).json({
          message: `Stok produk ${product.name} tidak mencukupi (tersedia: ${product.stock}).`,
        });
      }

      const itemPrice = Number(product.price);
      totalAmount += itemPrice * qty;
      orderItemsData.push({
        product_id: product.id,
        quantity: qty,
        price: itemPrice,
      });
    }

    const order = await Order.create(
      {
        user_id: req.user.id,
        total_amount: totalAmount,
        shipping_address: shipping_address.trim(),
        payment_proof_url: null,
        status: 'Menunggu Konfirmasi',
        extra_attributes: extra_attributes || null,
      },
      { transaction: t }
    );

    const rowsToInsert = orderItemsData.map((row) => ({
      ...row,
      order_id: order.id,
    }));

    await OrderItem.bulkCreate(rowsToInsert, { transaction: t });
    await t.commit();

    const result = await Order.findByPk(order.id, {
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image_url'] }],
        },
      ],
    });

    return res.status(201).json({
      message: 'Pesanan berhasil dibuat dengan status Menunggu Konfirmasi.',
      data: result,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal membuat pesanan.',
      error: error.message,
    });
  }
};

// 4. POST /api/orders/:id/payment-proof — Khusus Customer
const uploadPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!order) {
      if (req.file) removeFile(req.file.filename);
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    if (order.status !== 'Menunggu Konfirmasi') {
      if (req.file) removeFile(req.file.filename);
      return res.status(400).json({
        message: 'Bukti pembayaran hanya dapat diunggah saat pesanan berstatus Menunggu Konfirmasi.',
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'File bukti pembayaran wajib diunggah.' });
    }

    if (order.payment_proof_url) {
      removeFile(order.payment_proof_url);
    }

    const payment_proof_url = `/uploads/${req.file.filename}`;
    await order.update({ payment_proof_url });

    return res.status(200).json({
      message: 'Bukti pembayaran berhasil diunggah.',
      data: order,
    });
  } catch (error) {
    if (req.file) removeFile(req.file.filename);
    return res.status(500).json({
      message: 'Gagal mengunggah bukti pembayaran.',
      error: error.message,
    });
  }
};

// 5. PUT /api/orders/:id/cancel — Khusus Customer (hanya saat Menunggu Konfirmasi)
const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!order) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    if (order.status !== 'Menunggu Konfirmasi') {
      return res.status(400).json({
        message: 'Pesanan hanya dapat dibatalkan saat berstatus Menunggu Konfirmasi.',
      });
    }

    await order.update({ status: 'Dibatalkan' });

    return res.status(200).json({
      message: 'Pesanan berhasil dibatalkan.',
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal membatalkan pesanan.',
      error: error.message,
    });
  }
};

// 6. PUT /api/orders/:id/status — Khusus Admin (sinkronisasi stok & stock_movements)
const updateOrderStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['Diproses', 'Selesai', 'Dibatalkan'];
    if (!allowedStatuses.includes(status)) {
      await t.rollback();
      return res.status(400).json({
        message: 'Status tidak valid. Pilih: Diproses, Selesai, atau Dibatalkan.',
      });
    }

    const order = await Order.findByPk(id, {
      include: [{ model: OrderItem, as: 'items' }],
      transaction: t,
    });

    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    const oldStatus = order.status;

    // Validasi transisi status sesuai REQ-ORD-04
    const validTransitions = {
      'Menunggu Konfirmasi': ['Diproses', 'Dibatalkan'],
      'Diproses': ['Selesai', 'Dibatalkan'],
      'Selesai': [],
      'Dibatalkan': [],
    };

    if (!validTransitions[oldStatus] || !validTransitions[oldStatus].includes(status)) {
      await t.rollback();
      return res.status(400).json({
        message: `Perubahan status dari '${oldStatus}' ke '${status}' tidak diizinkan.`,
      });
    }

    // Jika Menunggu Konfirmasi -> Diproses: kurangi stok & catat mutasi KELUAR
    if (oldStatus === 'Menunggu Konfirmasi' && status === 'Diproses') {
      for (const item of order.items) {
        const product = await Product.findByPk(item.product_id, { transaction: t });
        if (!product || product.stock < item.quantity) {
          await t.rollback();
          return res.status(400).json({
            message: `Stok produk tidak mencukupi untuk memproses pesanan #${order.id}.`,
          });
        }

        await product.update(
          { stock: product.stock - item.quantity },
          { transaction: t }
        );

        await StockMovement.create(
          {
            product_id: product.id,
            type: 'KELUAR',
            quantity: item.quantity,
            notes: `Pengurangan stok otomatis dari pesanan #${order.id}`,
            extra_attributes: null,
          },
          { transaction: t }
        );
      }
    }

    // Jika Diproses -> Dibatalkan: kembalikan stok & catat mutasi MASUK
    if (oldStatus === 'Diproses' && status === 'Dibatalkan') {
      for (const item of order.items) {
        const product = await Product.findByPk(item.product_id, { transaction: t });
        if (product) {
          await product.update(
            { stock: product.stock + item.quantity },
            { transaction: t }
          );

          await StockMovement.create(
            {
              product_id: product.id,
              type: 'MASUK',
              quantity: item.quantity,
              notes: `Pengembalian stok otomatis karena pesanan #${order.id} dibatalkan`,
              extra_attributes: null,
            },
            { transaction: t }
          );
        }
      }
    }

    await order.update({ status }, { transaction: t });
    await t.commit();

    return res.status(200).json({
      message: `Status pesanan berhasil diperbarui menjadi ${status}.`,
      data: order,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal memperbarui status pesanan.',
      error: error.message,
    });
  }
};

// 7. DELETE /api/orders/:id — Khusus Admin (hanya saat status Dibatalkan)
const deleteOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, { transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    if (order.status !== 'Dibatalkan') {
      await t.rollback();
      return res.status(400).json({
        message: 'Hanya pesanan berstatus Dibatalkan yang dapat dihapus.',
      });
    }

    removeFile(order.payment_proof_url);
    await OrderItem.destroy({ where: { order_id: order.id }, transaction: t });
    await order.destroy({ transaction: t });
    await t.commit();

    return res.status(200).json({
      message: 'Pesanan berhasil dihapus.',
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({
      message: 'Gagal menghapus pesanan.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllOrders,
  getMyOrders,
  createOrder,
  uploadPaymentProof,
  cancelOrder,
  updateOrderStatus,
  deleteOrder,
};