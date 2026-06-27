require('dotenv').config()
const express = require('express')
const cors = require('cors')
const pool = require('./db.js')

const { register, login } = require('./routes/auth.js') 
const { getAllItems, getOneItem, createItem, updateItem, deleteItem, getMyItems } = require('./routes/items.js')
const { authenticateToken } = require('./middleware/auth.js')
const {upload} = require('./middleware/upload.js')
const app = express()

app.use(cors())
app.use(express.json()) // чтобы сервер понимал JSON в теле запроса

app.use('/uploads', express.static('uploads'))


app.get('/test', (req, res) => {
    res.json({message: 'Сервер работает!'})
})

app.get('/db-test', async(req, res) => {
    try{
        const result = await pool.query('SELECT 1 AS connected')
        res.json({ success: true, data: result.rows[0] })
    }catch(error){
        res.status(500).json({ success: false, error: error.message })
    }
})

app.post('/register', register)
app.post('/login', login) 
app.get('/items', getAllItems)
app.get('/items/:id', getOneItem)
app.get('/test-auth', authenticateToken, (req, res) => {
    res.json({ message: 'Токен работает!', user: req.user })
})
app.post('/items', 
    authenticateToken,
    upload.array('photos', 5),  
    createItem                 
)
app.put('/items/:id', authenticateToken, updateItem)
app.delete('/items/:id', authenticateToken, deleteItem)
app.get('/my-items', authenticateToken, getMyItems)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на порту ${PORT}`)
})
