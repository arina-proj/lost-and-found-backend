const bcrypt = require("bcrypt");
const pool = require('../db.js')
const jwt = require('jsonwebtoken')

async function register(req, res) {
  try {
    const { email, password, name } = req.body;

    if (!(email && password && name)) {
      return res.status(400).json({ message: "Введены не все поля!" });
    }

    const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Некорректный email" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Пароль должен быть минимум 6 символов" });
    }

    const freeEmail = await pool.query('SELECT * FROM users WHERE email = $1', [email])
    if (freeEmail.rows.length > 0 ){
        return res.status(409).json({ message: "Пользователь с таким email уже зарегистрирован" })
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const result = await pool.query('INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id', [email, hashedPassword, name ] )

    return res.status(201).json({message: "Пользователь зарегистрирован!", id: result.rows[0].id})

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Ошибка сервера" });
  }
}

async function login(req, res) {
    const {email, password} = req.body

    if (!(email && password)){
        return res.status(400).json({ message: "Email и пароль обязательны!" })
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email])

    if (result.rows.length === 0) return res.status(401).json({ message: "Неверный email или пароль" })

    
    const user = result.rows[0]

    const isValidPassword = await bcrypt.compare(password, user.password_hash)
    if (!isValidPassword) return res.status(401).json({ message:"Неверный email или пароль" })

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    )

    return res.status(200).json({
        token: token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role
        }
    })
}

module.exports = {register, login};
