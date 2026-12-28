const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Order } = require('../models');

// 1. GET /api/users — Khusus Admin (?search=<nama/email>)
const getAllUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const users = await User.findAll({
      where: whereClause,
      attributes: ['id', 'name', 'email', 'role', 'status'],
      order: [['id', 'ASC']],
    });

    return res.status(200).json({
      message: 'Daftar pengguna berhasil diambil.',
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil daftar pengguna.',
      error: error.message,
    });
  }
};

// 2. POST /api/users — Khusus Admin (otomatis role: 'Admin')
const createAdminUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({
        message: 'Nama, email, dan kata sandi wajib diisi.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Format email tidak valid.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: 'Kata sandi minimal 6 karakter.',
      });
    }

    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({
        message: 'Email sudah terdaftar.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'Admin',
      status: 'Aktif',
    });

    return res.status(201).json({
      message: 'Akun Admin baru berhasil ditambahkan.',
      data: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menambahkan akun Admin.',
      error: error.message,
    });
  }
};

// 3. PUT /api/users/:id — Khusus Admin ({ status: 'Aktif' | 'Nonaktif' })
const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Aktif', 'Nonaktif'].includes(status)) {
      return res.status(400).json({
        message: 'Status tidak valid. Pilih Aktif atau Nonaktif.',
      });
    }

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        message: 'Tidak dapat mengubah status akun yang sedang login.',
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        message: 'Pengguna tidak ditemukan.',
      });
    }

    await user.update({ status });

    return res.status(200).json({
      message: 'Status keaktifan akun berhasil diperbarui.',
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal memperbarui status pengguna.',
      error: error.message,
    });
  }
};

// 4. DELETE /api/users/:id — Khusus Admin (ditolak jika sedang login / punya riwayat orders)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        message: 'Tidak dapat menghapus akun yang sedang login.',
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        message: 'Pengguna tidak ditemukan.',
      });
    }

    const hasOrder = await Order.findOne({ where: { user_id: user.id } });
    if (hasOrder) {
      return res.status(400).json({
        message: 'Pengguna tidak dapat dihapus karena sudah memiliki riwayat transaksi pesanan.',
      });
    }

    await user.destroy();

    return res.status(200).json({
      message: 'Akun pengguna berhasil dihapus.',
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus akun pengguna.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  createAdminUser,
  updateUserStatus,
  deleteUser,
};