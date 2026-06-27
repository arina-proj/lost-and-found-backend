const pool = require('./db.js')

async function checkConnect() {
    try{
        const res = await pool.query('SELECT 1')

        console.log("Успешное подключение")
        console.log('Результат запроса:', res.rows)
    }catch(error){
        console.log('❌ Ошибка подключения:')
        console.log(error.message)
    }
}

checkConnect()