const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Fungsi pembantu membuat Access Token (1 jam) & Refresh Token (7 hari)
const generateTokens = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  const access_token = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: '1h',
  });

  const refresh_token = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d',
  });

  return { access_token, refresh_token };
};

// 1. POST /api/auth/register (REQ-AUTH-02)
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({
        message: 'Nama, email, dan kata sandi wajib diisi.',
      });
    }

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
        message: 'Email sudah terdaftar. Silakan gunakan email lain.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'Customer',
      status: 'Aktif',
    });

    return res.status(201).json({
      message: 'Registrasi akun Customer berhasil.',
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
      message: 'Terjadi kesalahan pada server saat registrasi.',
      error: error.message,
    });
  }
};

// 2. POST /api/auth/login (REQ-AUTH-03)
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !email.trim() || !password) {
      return res.status(400).json({
        message: 'Email dan kata sandi wajib diisi.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(401).json({
        message: 'Email atau kata sandi salah.',
      });
    }

    if (user.status === 'Nonaktif') {
      return res.status(403).json({
        message: 'Akun Anda sedang dinonaktifkan. Hubungi Admin Pawon Risra.',
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        message: 'Email atau kata sandi salah.',
      });
    }

    const { access_token, refresh_token } = generateTokens(user);

    return res.status(200).json({
      message: 'Login berhasil.',
      access_token,
      refresh_token,
      role: user.role,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan pada server saat login.',
      error: error.message,
    });
  }
};

// 3. POST /api/auth/refresh (REQ-AUTH-04)
const refreshToken = async (req, res) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(400).json({
        message: 'Refresh token wajib disertakan.',
      });
    }

    const decoded = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user || user.status === 'Nonaktif') {
      return res.status(401).json({
        message: 'Sesi tidak valid atau akun dinonaktifkan.',
      });
    }

    const newAccessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Access token berhasil diperbarui.',
      access_token: newAccessToken,
    });
  } catch (error) {
    return res.status(401).json({
      message: 'Refresh token tidak valid atau kedaluwarsa. Silakan login ulang.',
    });
  }
};

module.exports = { register, login, refreshToken };