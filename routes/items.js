const pool = require('../db.js')
const fs = require('fs')
const path = require('path')

async function getAllItems(req, res) {
    try {
        const { category } = req.query
        
        let queryText = `
            SELECT 
                items.*, 
                users.name as author_name,
                COALESCE(
                    (SELECT JSON_AGG(image_url) 
                     FROM photos 
                     WHERE photos.item_id = items.id),
                    '[]'::json
                ) as photos
            FROM 
                items 
            JOIN 
                users ON items.user_id = users.id
        `
        const queryParams = []
        
        if (category && (category === 'lost' || category === 'found')) {
            queryText += ` WHERE items.category = $1`
            queryParams.push(category)
        }
        
        queryText += ` ORDER BY items.created_at DESC`
        
        const result = await pool.query(queryText, queryParams)
        return res.status(200).json(result.rows)  // ← статус 200, не 201!
        
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" })
    }
}

async function getOneItem(req, res) {
    try{
        const item_id = req.params.id

        if (!item_id){
            return res.status(400).json({ message: "Не передан id" })
        }

        if (isNaN(item_id)) {
            return res.status(400).json({ message: "ID должен быть числом" })
        }

        const result = await pool.query(`
            SELECT 
                items.*, 
                users.name as author_name,
                COALESCE(
                    (SELECT JSON_AGG(image_url) 
                    FROM 
                        photos 
                    WHERE 
                        photos.item_id = items.id),
                    '[]'::json
                ) as photos
            FROM 
                items 
            JOIN 
                users ON items.user_id = users.id 
            WHERE items.id = $1`, [item_id])

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Объявление не найдено" })
            }

            return res.status(200).json(result.rows[0])

    } catch (error){
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" });
    }
}

async function createItem(req, res) {
    try{
        const {title, description, category, place, event_date} = req.body

        if (!(title && category)){
            return res.status(400).json({ message: "Заполните обязательные поля!" })}

        const user_id = req.user.id

        const result = await pool.query(`
            INSERT INTO 
            items (user_id, title, description, category, place, event_date, status) 
            VALUES ($1, $2, $3, $4, $5, $6, 'active')
            RETURNING id`, 
            [user_id, title, description, category, place, event_date])

        const item_id = result.rows[0].id

        if (req.files && req.files.length > 0){
            for (let i=0; i<req.files.length; i++){
                const currentFile = req.files[i]
                const photo = await pool.query(`
                    INSERT INTO photos (item_id, image_url)
                    VALUES ($1, $2)`,
                    [item_id, '/uploads/' + currentFile.filename])
            }
        }

        return res.status(201).json({
            message: "Объявление создано",
            itemId: item_id
        })

    }catch (error) {
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" });
    }
}

async function updateItem(req, res) {
    try{
        const item_id = req.params.id
        const { title, description, category, place, event_date, status } = req.body

        const checkItem = await pool.query(`SELECT * FROM items WHERE id=$1`, [item_id])

        if (checkItem.rows.length === 0){
            return res.status(404).json({ message: "Объявление не найдено" })
        }

        const oldItem = checkItem.rows[0]

        if (oldItem.user_id != req.user.id && req.user.role !== "admin"){
            return res.status(403).json({ message: "Нет прав для редактирования" })
        }

        const newTitle = title !== undefined ? title : oldItem.title
        const newDescription = description !== undefined ? description : oldItem.description
        const newCategory = category !== undefined ? category : oldItem.category
        const newPlace = place !== undefined ? place : oldItem.place
        const newEventDate = event_date !== undefined ? event_date : oldItem.event_date
        const newStatus = status !== undefined ? status : oldItem.status

        const result = await pool.query(`
            UPDATE items 
            SET title = $1, description = $2, category = $3, place = $4, event_date = $5, status = $6
            WHERE id = $7
            RETURNING *
        `, [newTitle, newDescription, newCategory, newPlace, newEventDate, newStatus, item_id])

        return res.status(200).json({
            message: "Объявление обновлено",
            item: result.rows[0]
        })
    }catch (error) {
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" });
    }
}

async function deleteItem(req, res) {
    try {
        const item_id = req.params.id

        const checkItem = await pool.query(`SELECT * FROM items WHERE id=$1`, [item_id])

        if (checkItem.rows.length === 0){
            return res.status(404).json({ message: "Объявление не найдено" })
        }

        const item = checkItem.rows[0]

        if (item.user_id != req.user.id && req.user.role !== "admin"){
            return res.status(403).json({ message: "Нет прав для редактирования" })
        }

        const photos = await pool.query(`SELECT * FROM photos WHERE photos.item_id = $1`, [item.id])

        for (const photo of photos.rows){
            const filePath = path.join(__dirname, '..', photo.image_url)
            fs.unlink(filePath, (err) => {
                if (err) console.error('Ошибка удаления файла:', err)
            })
        }
        

        await pool.query('DELETE FROM photos WHERE item_id = $1', [item_id])
        await pool.query('DELETE FROM items WHERE id = $1', [item_id])

        return res.status(200).json({ message: "Объявление удалено" })
        
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" });
    }
}

async function getMyItems(req, res) {
    try {
        const user = req.user
        const myItems = await pool.query(`
            SELECT * 
            FROM items WHERE items.user_id = $1 
            ORDER BY items.created_at DESC`, 
            [user.id])

        if (myItems.rows.length === 0) {
            return res.status(200).json([])
        }

        return res.status(200).json(myItems.rows)
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Ошибка сервера" });
    }
}

module.exports = {getAllItems, getOneItem, createItem, updateItem, deleteItem, getMyItems};
